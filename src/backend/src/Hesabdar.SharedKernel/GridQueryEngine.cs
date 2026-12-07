// حسابدار همیار ERP — SharedKernel: موتور GridQuery سرور-سمت (بند ۳۵؛ API_CONTRACTS بخش ۳)
// فیلتر/سورت/جستجو/صفحه‌بندی و زیرجمع روی IQueryable — هیچ بارگذاری کامل رکورد در حافظه ممنوع.
// فهرست ستون مجاز از سمت سرور اعتبارسنجی می‌شود (بند ۳ قرارداد)؛ جستجوی «شامل» روی شرح با ILike
// که در PostgreSQL با نمایه GIN pg_trgm سریع است (LedgerDbContext: description gin_trgm_ops).
using System.Globalization;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

namespace Hesabdar.SharedKernel;

/// <summary>پیکربندی ستون‌های مجاز یک گرید — سمت سرور whitelist اعمال می‌کند</summary>
public sealed class GridColumn
{
    public required string Name { get; init; }          // نام قراردادی snake_case
    public required LambdaExpression Selector { get; init; } // Expression ستون روی TEntity
    public bool TrgmSearchable { get; init; }            // ستون هدف جستجوی «شامل» (pg_trgm)
    public bool Numeric { get; init; }                   // قابل جمع در totals
}

public static class GridQueryEngine
{
    public sealed class Result
    {
        public required IReadOnlyList<object> Rows { get; init; }
        public required long TotalCount { get; init; }
        public required long TotalPages { get; init; }
        public required Dictionary<string, decimal> Totals { get; init; }
    }

    /// <summary>اعمال GridQuery روی پرس‌وجوی پایه (همیشه مقید به scope تنانت) — فقط ستون whitelist</summary>
    public static async Task<Result> ApplyAsync<TEntity>(
        IQueryable<TEntity> query,
        GridQueryRequest req,
        GridColumn[] columns,
        CancellationToken ct = default)
        where TEntity : class
    {
        var map = columns.ToDictionary(c => c.Name, StringComparer.Ordinal);

        foreach (var f in req.Filters ?? [])
            query = ApplyFilter(query, f, map.TryGetValue(f.Field, out var col) ? col : null);

        // جستجوی سریع «شامل» روی ستون شرح استاندارد (اولین ستون TrgmSearchable)
        if (!string.IsNullOrWhiteSpace(req.Search))
        {
            var col = columns.FirstOrDefault(c => c.TrgmSearchable);
            if (col is not null) query = ApplyContains(query, col, Digits.ToEnglishDigits(req.Search.Trim()));
        }

        var total = await query.LongCountAsync(ct);

        // مرتب‌سازی چندستونی — حداکثر ۵ ستون؛ پیش‌فرض اولین ستون صعودی برای پایداری صفحه‌بندی
        var sorts = (req.Sort ?? []).Where(s => map.ContainsKey(s.Field)).Take(5).ToArray();
        var ordered = query;
        for (var i = 0; i < sorts.Length; i++)
        {
            var col = map[sorts[i].Field];
            ordered = i == 0
                ? OrderBy(ordered, col, sorts[i].Direction == "desc")
                : ThenBy((IOrderedQueryable<TEntity>)ordered, col, sorts[i].Direction == "desc");
        }
        if (sorts.Length == 0) ordered = OrderBy(query, columns[0], false);

        var pageSize = Math.Clamp(req.PageSize, 1, 1000);
        var page = Math.Max(1, req.Page);
        var rows = await ordered.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        // زیرجمع سمت سرور روی کل مجموعه فیلترشده (نه فقط صفحه جاری)
        var totals = new Dictionary<string, decimal>();
        foreach (var tf in req.TotalsFields ?? [])
        {
            if (!map.TryGetValue(tf, out var col) || !col.Numeric) continue;
            var sum = await SumAsync(query, col, ct);
            totals[tf] = sum;
        }

        return new Result
        {
            Rows = rows.Cast<object>().ToList(),
            TotalCount = total,
            TotalPages = (long)Math.Ceiling(total / (double)pageSize),
            Totals = totals,
        };
    }

    private static IQueryable<TEntity> ApplyFilter<TEntity>(IQueryable<TEntity> q, GridFilter f, GridColumn? col)
        where TEntity : class
    {
        if (col is null) return q; // ستون ناشناس — نادیده (deny-by-default)
        var isText = col.Selector.ReturnType == typeof(string);
        string? v = f.Value is null ? null : Digits.ToEnglishDigits(f.Value.ToString()!.Trim());
        string? v2 = f.Value2 is null ? null : Digits.ToEnglishDigits(f.Value2.ToString()!.Trim());

        return f.Operator switch
        {
            "contains" => isText ? ApplyContains(q, col, v ?? "") : q,
            "equals" => ApplyCompare(q, col, v, Expression.Equal, isText),
            "notEquals" => ApplyCompare(q, col, v, Expression.NotEqual, isText),
            "startsWith" => isText ? ApplyLike(q, col, $"{v}%") : q,
            "endsWith" => isText ? ApplyLike(q, col, $"%{v}") : q,
            "gt" => ApplyCompare(q, col, v, Expression.GreaterThan, isText),
            "lt" => ApplyCompare(q, col, v, Expression.LessThan, isText),
            "between" => ApplyBetween(q, col, v, v2, isText),
            "empty" => ApplyEmpty(q, col, true, isText),
            "notEmpty" => ApplyEmpty(q, col, false, isText),
            _ => q,
        };
    }

    private static IQueryable<TEntity> ApplyContains<TEntity>(IQueryable<TEntity> q, GridColumn col, string needle)
        where TEntity : class
        => ApplyLike(q, col, $"%{needle}%");

    private static IQueryable<TEntity> ApplyLike<TEntity>(IQueryable<TEntity> q, GridColumn col, string pattern)
        where TEntity : class
    {
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        // الگوی استاندارد EF.Functions.Like در expression tree — ترجمه به LIKE با pg_trgm روی ستون هدف
        var efFunctions = Expression.Property(null, typeof(EF).GetProperty(nameof(EF.Functions))!);
        var like = Expression.Call(
            typeof(DbFunctionsExtensions),
            nameof(DbFunctionsExtensions.Like),
            Type.EmptyTypes,
            efFunctions,
            prop,
            Expression.Constant(pattern));
        return q.Where(Expression.Lambda<Func<TEntity, bool>>(like, entity));
    }

    private static IQueryable<TEntity> ApplyCompare<TEntity>(IQueryable<TEntity> q, GridColumn col, string? value, Func<Expression, Expression, BinaryExpression> op, bool isText)
        where TEntity : class
    {
        if (value is null) return q;
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        var constant = ConvertTo(prop.Type, value);
        if (constant is null) return q;
        var lambda = Expression.Lambda<Func<TEntity, bool>>(op(prop, constant), entity);
        return q.Where(lambda);
    }

    private static IQueryable<TEntity> ApplyBetween<TEntity>(IQueryable<TEntity> q, GridColumn col, string? v1, string? v2, bool isText)
        where TEntity : class
    {
        if (v1 is null || v2 is null) return q;
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        var lo = ConvertTo(prop.Type, v1);
        var hi = ConvertTo(prop.Type, v2);
        if (lo is null || hi is null) return q;
        var body = Expression.AndAlso(Expression.GreaterThanOrEqual(prop, lo), Expression.LessThanOrEqual(prop, hi));
        return q.Where(Expression.Lambda<Func<TEntity, bool>>(body, entity));
    }

    private static IQueryable<TEntity> ApplyEmpty<TEntity>(IQueryable<TEntity> q, GridColumn col, bool empty, bool isText)
        where TEntity : class
    {
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        Expression body;
        if (prop.Type == typeof(string))
        {
            var nullCheck = Expression.Equal(prop, Expression.Constant(null, typeof(string)));
            var emptyCheck = Expression.Equal(prop, Expression.Constant(string.Empty));
            body = empty ? Expression.OrElse(nullCheck, emptyCheck) : Expression.AndAlso(Expression.Not(nullCheck), Expression.Not(emptyCheck));
        }
        else
        {
            body = empty ? Expression.Equal(prop, Expression.Constant(null, prop.Type)) : Expression.NotEqual(prop, Expression.Constant(null, prop.Type));
        }
        return q.Where(Expression.Lambda<Func<TEntity, bool>>(body, entity));
    }

    private static IQueryable<TEntity> OrderBy<TEntity>(IQueryable<TEntity> q, GridColumn col, bool desc)
    {
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        var lambda = Expression.Lambda(prop, entity);
        var method = desc ? "OrderByDescending" : "OrderBy";
        var call = Expression.Call(typeof(Queryable), method, new[] { typeof(TEntity), col.Selector.ReturnType }, q.Expression, Expression.Quote(lambda));
        return q.Provider.CreateQuery<TEntity>(call);
    }

    private static IQueryable<TEntity> ThenBy<TEntity>(IOrderedQueryable<TEntity> q, GridColumn col, bool desc)
    {
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        var lambda = Expression.Lambda(prop, entity);
        var method = desc ? "ThenByDescending" : "ThenBy";
        var call = Expression.Call(typeof(Queryable), method, new[] { typeof(TEntity), col.Selector.ReturnType }, q.Expression, Expression.Quote(lambda));
        return q.Provider.CreateQuery<TEntity>(call);
    }

    private static async Task<decimal> SumAsync<TEntity>(IQueryable<TEntity> q, GridColumn col, CancellationToken ct)
    {
        var entity = Expression.Parameter(typeof(TEntity), "e");
        var prop = Expression.Invoke(col.Selector, entity);
        var conv = Expression.Convert(prop, typeof(decimal));
        var lambda = Expression.Lambda<Func<TEntity, decimal>>(conv, entity);
        return await q.SumAsync(lambda, ct);
    }

    /// <summary>تبدیل رشته مقدار به نوع ستون (تاریخ ISO / عدد / enum وضعیت) — مقدار نامعتبر = فیلتر نادیده</summary>
    private static ConstantExpression? ConvertTo(Type target, string value)
    {
        try
        {
            if (target == typeof(string)) return Expression.Constant(value);
            if (target == typeof(DateOnly)) return Expression.Constant(DateOnly.Parse(value, CultureInfo.InvariantCulture));
            if (target == typeof(DateTime)) return Expression.Constant(DateTime.Parse(value, CultureInfo.InvariantCulture));
            if (target == typeof(long)) return Expression.Constant(long.Parse(value, CultureInfo.InvariantCulture));
            if (target == typeof(int)) return Expression.Constant(int.Parse(value, CultureInfo.InvariantCulture));
            if (target == typeof(decimal)) return Expression.Constant(decimal.Parse(value, CultureInfo.InvariantCulture));
            if (target.IsEnum) return Expression.Constant(Enum.Parse(target, value, true));
            return null;
        }
        catch (FormatException) { return null; }
        catch (OverflowException) { return null; }
    }
}
