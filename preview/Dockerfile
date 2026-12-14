# Static-only Kube Dojo Academy image (AC-05): no terminal, no API, no cluster credentials.
FROM nginxinc/nginx-unprivileged:1.27-alpine

USER root
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf
COPY preview/nginx.conf /etc/nginx/conf.d/academy.conf
COPY preview/public/ /usr/share/nginx/html/
RUN chmod -R a+rX /usr/share/nginx/html /etc/nginx/conf.d/academy.conf

USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s CMD ["wget", "-q", "-O", "-", "http://127.0.0.1:8080/healthz"]
