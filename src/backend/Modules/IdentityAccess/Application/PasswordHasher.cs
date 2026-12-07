// حسابدار همیار ERP — Identity & Access — Application: هش رمز Argon2id (SECURITY_ARCHITECTURE بخش ۳.۴)
// پارامترها مطابق توصیه حداقلی جاری OWASP Password Storage Cheat Sheet (فاز ۴ تثبیت — پیش‌فرض امن):
// memory=19456 KiB (۱۹ MiB)، iterations=2، parallelism=1؛ salt تصادفی ۱۶ بایتی برای هر رمز؛
// خروجی encode شده با شناسه پارامترها تا ارتقای پارامتر در نسخه‌های بعد بدون شکست Verify ممکن باشد.
// هیچ رمزی بازیابی‌پذیر ذخیره نمی‌شود (RULES ق۱۲ — الگوی «سوپروایزر فقط با هش»).
using System.Security.Cryptography;
using Konscious.Security.Cryptography;

namespace Hesabdar.Modules.IdentityAccess.Application;

public static class PasswordHasher
{
    private const int SaltSize = 16;
    private const int HashSize = 32;
    private const int MemoryKib = 19456;
    private const int Iterations = 2;
    private const int Parallelism = 1;
    private const string AlgoId = "argon2id";

    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltSize);
        var hash = Derive(password, salt);
        return $"{AlgoId}${"m=" + MemoryKib + ",t=" + Iterations + ",p=" + Parallelism}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
    }

    public static bool Verify(string password, string encoded)
    {
        var parts = encoded.Split('$', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 4 || parts[0] != AlgoId) return false;
        var parsed = parts[1].Split(',').Select(p => p.Split('=')).ToDictionary(a => a[0], a => int.Parse(a[1]));
        if (!parsed.TryGetValue("m", out var memory) || !parsed.TryGetValue("t", out var iter) || !parsed.TryGetValue("p", out var par)) return false;
        var salt = Convert.FromBase64String(parts[2]);
        var expected = Convert.FromBase64String(parts[3]);
        var actual = Derive(password, salt, memory, iter, par);
        return CryptographicOperations.FixedTimeEquals(actual, expected);
    }

    private static byte[] Derive(string password, byte[] salt, int memory = MemoryKib, int iterations = Iterations, int parallelism = Parallelism)
    {
        using var hasher = new Argon2id(System.Text.Encoding.UTF8.GetBytes(password))
        {
            Salt = salt,
            MemorySize = memory,
            Iterations = iterations,
            DegreeOfParallelism = parallelism,
        };
        return hasher.GetBytes(HashSize);
    }
}
