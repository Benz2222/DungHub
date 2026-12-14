# The React build is copied into wwwroot, so one container serves both the site and the API.
FROM node:24-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /app
COPY global.json .editorconfig ./
COPY backend/Directory.Build.props backend/Directory.Packages.props backend/
COPY backend/src/DungHub.Api/DungHub.Api.csproj backend/src/DungHub.Api/
COPY backend/src/DungHub.Business/DungHub.Business.csproj backend/src/DungHub.Business/
COPY backend/src/DungHub.Data/DungHub.Data.csproj backend/src/DungHub.Data/
RUN dotnet restore backend/src/DungHub.Api
COPY docs/roadmap-seed.md docs/
COPY backend/src/ backend/src/
RUN dotnet publish backend/src/DungHub.Api -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out ./
COPY --from=web /web/dist ./wwwroot
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "DungHub.Api.dll"]
