# Include in the blog HTTPS server only.
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_comp_level 5;
gzip_types text/plain text/css text/javascript application/javascript application/json application/xml text/xml application/rss+xml image/svg+xml;

location = /robots.txt { expires 10m; }
location = /sitemap.xml { expires 1h; }

location ^~ /_next/static/ {
    expires 365d;
    limit_rate $blog_rate;
    limit_conn blog_ai_connections 3;
    limit_conn_status 429;
}
location ~* ^/assets/(images|blog)/ {
    if ($blog_ai) { return 403; }
    expires 7d;
}
location / {
    limit_req zone=blog_ai_requests burst=8 nodelay;
    limit_req_status 429;
    limit_conn blog_ai_connections 3;
    limit_conn_status 429;
    limit_rate $blog_rate;
    try_files $uri.html $uri $uri/ =404;
}
