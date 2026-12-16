# kubedojo server image (hosted mode). Local users run the release binary.
FROM node:26-alpine AS web
WORKDIR /src/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --silent
COPY web/ ./
RUN npm run build -- --outDir /out --emptyOutDir

FROM golang:1.26.12-alpine3.25@sha256:d8fb4fff81351d1107e8cf6e1e542e556dcb78bb55e70631c65813e4a4e685dd AS build
WORKDIR /src
ENV GOTOOLCHAIN=local
COPY go.mod go.sum ./
# Do not silently build with a different toolchain than CI and GoReleaser.
RUN expected="$(awk '$1 == "go" { print "go" $2; exit }' go.mod)" \
 && actual="$(go env GOVERSION)" \
 && if [ "$actual" != "$expected" ]; then echo "Go toolchain mismatch: expected $expected, got $actual" >&2; exit 1; fi \
 && go mod download
COPY . .
COPY --from=web /out ./internal/webui/dist
ARG VERSION=dev
RUN CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -X main.version=${VERSION}" -o /kubedojo ./cmd/kubedojo

# Compile kind with the same patched Go standard library as the server.
# The upstream release binaries carry an older toolchain.
FROM build AS kind-build
ARG KIND_VERSION=v0.33.0
RUN CGO_ENABLED=0 go install -trimpath -ldflags="-s -w" sigs.k8s.io/kind@${KIND_VERSION} \
 && /go/bin/kind version

FROM alpine:3.25 AS runtime
RUN apk upgrade --no-cache \
 && apk add --no-cache ca-certificates docker-cli tini \
 && adduser -D -u 10001 kubedojo && mkdir -p /data && chown kubedojo /data
COPY --from=kind-build /go/bin/kind /usr/local/bin/kind
COPY --from=build /kubedojo /usr/local/bin/kubedojo
USER 10001
ENV KUBEDOJO_DATA=/data KUBEDOJO_ADDR=0.0.0.0:4400
EXPOSE 4400
ENTRYPOINT ["/sbin/tini", "--", "kubedojo"]
CMD ["serve"]
