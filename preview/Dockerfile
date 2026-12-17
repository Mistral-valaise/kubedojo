# Static-only Kube Dojo Academy image (AC-05): FROM scratch, zero OS packages,
# zero shell, no API, no terminal, and no cluster credentials.
FROM --platform=$BUILDPLATFORM golang:1.26-alpine AS build
ARG TARGETOS
ARG TARGETARCH
WORKDIR /src
COPY preview/server.go ./server.go
COPY preview/public/ ./public/
RUN test -s public/index.html && CGO_ENABLED=0 GOOS=${TARGETOS:-linux} GOARCH=${TARGETARCH:-amd64} \
    go build -trimpath -ldflags="-s -w" -o /academy ./server.go

FROM scratch
COPY --from=build /academy /academy
USER 65532:65532
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s CMD ["/academy", "-healthcheck"]
ENTRYPOINT ["/academy"]
