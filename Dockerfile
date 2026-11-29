FROM nginx:1.28-alpine
COPY index.html style.css app.js flow.mjs street-match.mjs streets.mjs /usr/share/nginx/html/
COPY default.conf /etc/nginx/conf.d/default.conf
