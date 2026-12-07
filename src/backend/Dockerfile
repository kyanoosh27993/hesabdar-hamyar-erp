# حسابدار همیار ERP — Dockerfile Backend (فاز ۴-ب — پایه استقرار فاز ۹)
# چندمرحله‌ای: build در SDK 8 → اجرا در runtime ASP.NET Core 8؛ Secretها فقط با env (SECURITY ۷.۲)
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY Directory.Build.props ./
COPY HesabdarHamyar.sln ./
COPY src/Hesabdar.SharedKernel ./src/Hesabdar.SharedKernel
COPY src/Hesabdar.Api.Host ./src/Hesabdar.Api.Host
COPY Modules ./Modules
COPY tests ./tests
RUN dotnet restore HesabdarHamyar.sln
RUN dotnet publish src/Hesabdar.Api.Host/Hesabdar.Api.Host.csproj -c Release -o /app --nologo

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app
COPY --from=build /app ./
# پورت و envهای عملیاتی در استقرار تزریق می‌شوند:
#   HESABDAR_DB، HESABDAR_JWT_SIGNING_KEY، HESABDAR_AUDIT_HMAC_KEY،
#   HESABDAR_LICENSE_HMAC_KEY، HESABDAR_BOOTSTRAP_PASSWORD، HESABDAR_MIGRATE_ON_START
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENTRYPOINT ["dotnet", "Hesabdar.Api.Host.dll"]
