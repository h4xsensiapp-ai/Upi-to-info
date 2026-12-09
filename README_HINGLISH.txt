H4X DEEP - UPI INFO API PLATFORM
=================================

IMPORTANT
- Default provider is SANDBOX with fictional test fixtures only:
  demo@upi and shop@upi.
- This project does not perform reverse lookup of private customer identity,
  phone numbers, email addresses, bank details or leaked datasets.
- Production provider integration must be authorized, consent-based and
  limited to fields the provider is legally allowed to disclose.
- API keys are stored as SHA-256 hashes; the raw key is shown only once.

HOSTING (cPanel)
1. Create a MySQL database and database user in cPanel. Grant ALL privileges.
2. Import database.sql using phpMyAdmin.
3. Upload all project files into public_html (or a subfolder).
4. Copy config/config.example.php to config/config.php and edit DB details
   plus app.base_url. The included config.php is a local example; replace it.
5. Set PHP version to 8.1 or newer and enable PDO MySQL.
6. Generate an admin password hash:
   php -r "echo password_hash('YOUR_LONG_PASSWORD', PASSWORD_DEFAULT), PHP_EOL;"
   If shell PHP is unavailable, run a temporary local PHP file containing
   echo password_hash('YOUR_LONG_PASSWORD', PASSWORD_DEFAULT); then delete it.
7. In phpMyAdmin run:
   INSERT INTO admins(username,password_hash) VALUES('admin','PASTE_HASH');
8. Open https://your-domain.com/admin/login.php and sign in.
9. Create an API key in API Keys. Copy the raw key immediately.
10. Test:
   https://your-domain.com/api/upi?key=YOUR_KEY&upi_id=demo%40upi

NGINX
The .htaccess file is for Apache only. Add this location rule to the site's
server block:
location = /api/upi { rewrite ^ /api/upi.php last; }
Ensure PHP-FPM is configured for .php files.

SECURITY CHECKLIST
- Use HTTPS only; never expose admin credentials or API keys in screenshots.
- Restrict config/ from web access at the web-server level (Apache rule included).
- Use a strong unique admin password and rotate keys if exposed.
- Configure CORS with exact trusted origins; do not use * with credentials.
- Back up MySQL and protect backups from public access.
- Add server-level rate limiting/WAF for high-traffic deployments.
- The included endpoint logs successful provider calls; invalid-key/format
  attempts are not currently logged to avoid writing unauthenticated noise.
- This starter uses a sandbox Resolver. Review and implement a provider adapter
  only under a valid provider contract and applicable privacy requirements.

FOLDER MAP
config/       Database bootstrap, helpers, provider adapter
api/          JSON endpoint
admin/        Login, dashboard, keys, logs, settings
assets/       Responsive CSS and JavaScript
index.php     Home + live tester
docs.php      Integration documentation
database.sql  MySQL schema
.htaccess     Apache clean route and basic protection
