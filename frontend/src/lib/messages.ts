// Every user-facing text, as [Turkish, English]. Turkish is the default.
export type Lang = "tr" | "en";

const MESSAGES = {
  // ---------------------------------------------------------------- General
  app_name: ["Yapay Zeka Veri Anonimleştirme Platformu", "AI Data Anonymization Platform"],
  language: ["Dil", "Language"],
  loading: ["Yükleniyor…", "Loading…"],
  refresh: ["Yenile", "Refresh"],
  refreshing: ["Yenileniyor…", "Refreshing…"],
  cancel: ["İptal", "Cancel"],
  close: ["Kapat", "Close"],
  show: ["Göster", "Show"],
  hide: ["Gizle", "Hide"],
  field_required: ["Bu alan zorunludur.", "This field is required."],
  unsaved_confirm: [
    "Kaydedilmemiş bilgiler silinecek. Devam edilsin mi?",
    "Unsaved input will be lost. Continue?",
  ],
  clear: ["Temizle", "Clear"],
  yes: ["Evet", "Yes"],
  no: ["Hayır", "No"],
  comment_optional: ["Yorum (isteğe bağlı)", "Comment (optional)"],
  job_ref: ["iş {id}", "job {id}"],

  // ------------------------------------------------------- Sign in, register
  signin_title: ["Giriş yap", "Sign in"],
  signin_submit: ["Giriş yap", "Sign in"],
  signin_busy: ["Giriş yapılıyor…", "Signing in…"],
  signin_to_register: ["Hesabınız yok mu? Hesap oluşturun", "No account? Create one"],
  register_title: ["Hesap oluştur", "Create account"],
  register_submit: ["Hesap oluştur", "Create account"],
  register_busy: ["Hesap oluşturuluyor…", "Creating account…"],
  register_to_signin: ["Zaten hesabınız var mı? Giriş yapın", "Already have an account? Sign in"],
  register_role_note: [
    "Yeni hesaplar Kullanıcı rolüyle açılır.",
    "New accounts are created with the User role.",
  ],
  forgot_password: ["Şifremi unuttum", "Forgot password"],
  forgot_password_help: [
    "Şifrenizi yöneticiniz sıfırlayabilir. Yöneticinize kullanıcı adınızı iletin; size yeni bir şifre verecektir.",
    "Your administrator can reset your password. Tell them your username and they will give you a new one.",
  ],
  required_legend: ["* işaretli alanlar zorunludur.", "Fields marked * are required."],
  username: ["Kullanıcı adı", "Username"],
  password: ["Şifre", "Password"],
  password_confirm: ["Şifre (tekrar)", "Confirm password"],
  password_show: ["Şifreyi göster", "Show password"],
  password_hide: ["Şifreyi gizle", "Hide password"],
  username_rules: [
    "3–128 karakter. Baştaki ve sondaki boşluklar sayılmaz.",
    "3–128 characters. Spaces at the start and end do not count.",
  ],
  password_rules: ["8–256 karakter.", "8–256 characters."],
  username_required: ["Kullanıcı adını girin.", "Enter a username."],
  username_too_short: [
    "Kullanıcı adı en az 3 karakter olmalı.",
    "The username must be at least 3 characters.",
  ],
  username_too_long: [
    "Kullanıcı adı en fazla 128 karakter olabilir.",
    "The username can be at most 128 characters.",
  ],
  username_invisible: [
    "Kullanıcı adı görünmeyen karakterler içeremez.",
    "The username cannot contain invisible characters.",
  ],
  password_required: ["Şifreyi girin.", "Enter a password."],
  password_too_short: ["Şifre en az 8 karakter olmalı.", "The password must be at least 8 characters."],
  password_too_long: [
    "Şifre en fazla 256 karakter olabilir.",
    "The password can be at most 256 characters.",
  ],
  password_confirm_required: ["Şifreyi tekrar girin.", "Enter the password again."],
  password_mismatch: ["Şifreler aynı değil.", "The passwords do not match."],
  sign_out: ["Çıkış yap", "Sign out"],
  sign_out_incomplete: [
    "Sunucuya ulaşılamadığı için çıkış tamamlanamadı. Ortak bir bilgisayardaysanız bağlantı gelince giriş yapıp tekrar çıkın.",
    "The server could not be reached, so sign-out is incomplete. On a shared computer, sign in and sign out again once you are back online.",
  ],
  session_expired: [
    "Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.",
    "Your session has expired. Please sign in again.",
  ],
  invalid_credentials: ["Kullanıcı adı veya şifre hatalı.", "Incorrect username or password."],
  username_taken: ["Bu kullanıcı adı zaten kullanılıyor.", "This username is already taken."],
  user_not_found: ["Kullanıcı bulunamadı.", "The user was not found."],

  // ----------------------------------------------------------- Server errors
  sql_login_failed: [
    "SQL Server kullanıcı adını veya şifreyi kabul etmedi. Bilgileri kontrol edip tekrar deneyin.",
    "SQL Server rejected the username or password. Check them and try again.",
  ],
  sql_database_unavailable: [
    "Veritabanı bulunamadı veya bu kullanıcının erişim izni yok. Veritabanı alanını boş bırakıp listeleyebilirsiniz.",
    "The database was not found or this login cannot access it. Leave the database field empty to list what is available.",
  ],
  sql_unreachable: [
    "SQL Server'a ulaşılamadı. Sunucu adresini, portu ve sunucunun çalıştığını kontrol edin. Uygulama Docker'da çalışıyorsa 127.0.0.1 yerine SQL Server kapsayıcısının adını (mssql) yazın.",
    "SQL Server could not be reached. Check the host, the port and that the server is running. If the app runs in Docker, use the SQL Server container's name (mssql) instead of 127.0.0.1.",
  ],
  sql_driver_missing: [
    "Uygulama sunucusunda SQL Server ODBC sürücüsü kurulu değil. Yöneticinize başvurun.",
    "The SQL Server ODBC driver is not installed on the application server. Contact your administrator.",
  ],
  sql_tls_failed: [
    "SQL Server ile güvenli bağlantı kurulamadı. Yöneticinize başvurun.",
    "A secure connection to SQL Server could not be established. Contact your administrator.",
  ],
  sql_permission_denied: [
    "Bu SQL Server kullanıcısının gerekli izni yok.",
    "This SQL Server login does not have the required permission.",
  ],
  sql_error: [
    "SQL Server işlemi tamamlanamadı. Ayrıntılar sunucu günlüğünde.",
    "The SQL Server operation failed. Details are in the server log.",
  ],
  connection_invalid: [
    "Bağlantı bilgileri eksik veya geçersiz.",
    "The connection details are missing or invalid.",
  ],
  backup_failed: [
    "Yedek alınamadı veya doğrulanamadı. Ayrıntılar sunucu günlüğünde.",
    "The backup could not be created or verified. Details are in the server log.",
  ],
  backup_invalid: [
    "Yedekleme isteği geçersiz. Kullanıcı adını ve şifreyi kontrol edin; veritabanı adında yalnızca İngilizce harf, rakam ve alt çizgi olabilir.",
    "The backup request is invalid. Check the username and password; the database name may contain only English letters, digits and underscores.",
  ],
  backup_path_unavailable: [
    "SQL Server yedek klasörüne erişemiyor. Yöneticiniz BACKUP_SERVER_DIR ayarını ve klasör izinlerini kontrol etmeli.",
    "SQL Server cannot access the backup folder. Your administrator should check BACKUP_SERVER_DIR and the folder permissions.",
  ],
  restore_failed: [
    "Veritabanı yedekten geri yüklenemedi. Ayrıntılar sunucu günlüğünde.",
    "The database could not be restored from the backup. Details are in the server log.",
  ],
  update_failed: [
    "Güncelleme başarısız oldu ve geri alındı.",
    "The update failed and was rolled back.",
  ],
  update_refused: ["Güncelleme başlatılamadı.", "The update could not be started."],
  update_not_confirmed: ["Güncelleme onaylanmadı.", "The update was not confirmed."],
  update_validation_failed: [
    "Güncellenen veriler doğrulanamadı. Değişiklikler geri alındı.",
    "The updated data could not be verified. The changes were rolled back.",
  ],
  no_approved_columns: [
    "Onaylanmış sütun yok. Önce Onay Merkezi'nde en az bir sütunu onaylayın.",
    "There are no approved columns. Approve at least one in the Approval Center first.",
  ],
  masking_unavailable: [
    "Bu iş için maskeleme hazırlanamadı. İş daha önce tamamlandıysa yeni bir keşif çalıştırın.",
    "Masking could not be prepared for this job. If the job was already completed, run a new discovery.",
  ],
  missing_backup_path: [
    "Güncellemeden önce doğrulanmış bir yedek seçin.",
    "Select a verified backup before updating.",
  ],
  backup_outside_backup_dir: [
    "Seçilen yedek, tanımlı yedek klasöründe değil.",
    "The selected backup is not in the configured backup folder.",
  ],
  backup_file_missing: ["Yedek dosyası bulunamadı.", "The backup file was not found."],
  backup_record_missing: [
    "Bu dosya bu platformda alınmış bir yedek değil.",
    "This file is not a backup created by this platform.",
  ],
  backup_unverified: ["Bu yedek doğrulanmamış.", "This backup is not verified."],
  backup_database_mismatch: [
    "Seçilen yedek başka bir veritabanına ait.",
    "The selected backup belongs to a different database.",
  ],
  backup_job_mismatch: [
    "Seçilen yedek başka bir işe ait. Bu iş için yeni bir yedek alın.",
    "The selected backup belongs to a different job. Create a new backup for this job.",
  ],
  database_required: ["Bir veritabanı seçin.", "Select a database."],
  unsafe_identifier: [
    "Veritabanı, tablo veya sütun adında desteklenmeyen karakterler var.",
    "The database, table or column name contains unsupported characters.",
  ],
  illegal_transition: [
    "Bu aşamadan seçilen aşamaya geçilemez. Sayfayı yenileyip tekrar deneyin.",
    "You cannot move to the selected phase from here. Refresh and try again.",
  ],
  classification_failed: [
    "Sınıflandırma tamamlanamadı. Yapay zeka hizmetinin çalıştığını kontrol edip tekrar deneyin.",
    "Classification failed. Check that the AI service is running and try again.",
  ],
  server_name_taken: ["Bu adla kayıtlı bir sunucu var.", "A server with this name already exists."],
  server_not_found: ["Sunucu bulunamadı.", "The server was not found."],
  server_in_use: [
    "Bu sunucuyu kullanan bağlantılar olduğu için silinemez.",
    "This server cannot be deleted because connections still use it.",
  ],
  network: [
    "Uygulama sunucusuna ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
    "The application server could not be reached. Check your connection and try again.",
  ],
  forbidden: ["Bu işlem için yetkiniz yok.", "You do not have permission to do this."],
  not_found: ["İstenen kayıt bulunamadı.", "The requested item was not found."],
  invalid_request: [
    "Girilen bilgiler geçersiz. Alanları kontrol edin.",
    "Some of the values are invalid. Check the fields.",
  ],
  conflict: [
    "İşlem mevcut durumla çakıştığı için yapılamadı.",
    "The action conflicts with the current state.",
  ],
  server_error: [
    "Sunucuda bir hata oluştu. Lütfen daha sonra tekrar deneyin.",
    "Something went wrong on the server. Please try again later.",
  ],

  // ------------------------------------------------------------------- Shell
  workspace: ["Çalışma alanı", "Workspace"],
  tab_dashboard: ["Kontrol Paneli", "Dashboard"],
  tab_schema: ["Şema ve Örnekler", "Schema & Samples"],
  tab_approval: ["Onay Merkezi", "Approval Center"],
  tab_backup: ["Yedekleme Merkezi", "Backup Center"],
  tab_execution: ["Yürütme İzleyicisi", "Execution Monitor"],
  tab_audit: ["Denetim Günlüğü", "Audit Log"],
  tab_workflow: ["İş Akışı", "Workflow"],
  tab_settings: ["Ayarlar", "Settings"],
  tab_servers: ["Sunucular", "Servers"],
  tab_users: ["Kullanıcılar", "Users"],
  footer_safety: [
    "Tablo yapısı değiştirilmez · parametreli güncellemeler · yabancı anahtar bütünlüğü",
    "Table structure is not changed · parameterized updates · foreign-key integrity",
  ],
  footer_ai: ["Yapay zeka yerel olarak çalışır (Ollama)", "AI runs locally (Ollama)"],
  wire_connection: ["Bağlantı", "Connection"],
  wire_target: ["hedef:", "target:"],
  wire_last: ["son işlem:", "last action:"],
  wire_unset: ["Veritabanı bağlantısı yok", "No database connection"],
  wire_unverified: ["Bağlantı henüz test edilmedi", "Connection not tested yet"],
  wire_verified: ["Veritabanı bağlantısı doğrulandı", "Database connection verified"],
  wire_failed: ["Veritabanı bağlantısı başarısız", "Database connection failed"],
  wire_offline: ["Uygulama sunucusuna ulaşılamıyor", "Application server unreachable"],
  seconds_ago: ["{n} sn önce", "{n}s ago"],
  minutes_ago: ["{n} dk önce", "{n}m ago"],
  hours_ago: ["{n} sa önce", "{n}h ago"],
  recent_calls: ["Son bağlantı ve keşif işlemleri", "Recent connection and discovery actions"],
  recent_calls_empty: [
    "Henüz işlem yok. Yalnızca bu bölümdeki bağlantı ve keşif işlemleri listelenir.",
    "Nothing yet. Only connection and discovery actions from this panel are listed.",
  ],
  call_test_connection: ["Bağlantı testi", "Connection test"],
  call_list_databases: ["Veritabanı listesi", "Database list"],
  call_list_schemas: ["Şema listesi", "Schema list"],
  call_discover: ["Şema keşfi", "Schema discovery"],
  call_discover_cached: ["Şema keşfi (önbellekten)", "Schema discovery (cached)"],

  skip_to_content: ["İçeriğe geç", "Skip to content"],
  go_to_connection: ["Bağlantı ve keşif bölümüne git", "Go to connection and discovery"],
  go_to_page: ["{page} sayfasına git", "Go to {page}"],
  page_forbidden_title: ["Bu sayfa yöneticilere özel", "This page is for administrators"],
  page_forbidden: [
    "Hesabınızın bu sayfayı açma yetkisi yok. Gerekiyorsa yöneticinize başvurun.",
    "Your account cannot open this page. Contact your administrator if you need it.",
  ],
  page_missing_title: ["Sayfa bulunamadı", "Page not found"],
  page_missing: ["Bu adreste bir sayfa yok.", "There is no page at this address."],

  // --------------------------------------------------------------- Dashboard
  dash_welcome: ["Çalışma alanınıza hoş geldiniz", "Welcome to your workspace"],
  dash_intro: [
    "Hassas veritabanı bilgilerini tek bir güvenli çalışma alanında keşfedin, inceleyin ve anonimleştirin.",
    "Discover, review, and anonymize sensitive database information in one secure workspace.",
  ],
  dash_databases: ["Veritabanları", "Databases"],
  dash_databases_note: [
    "Bağlanılan sunucuda bulunan veritabanları",
    "Databases found on the connected server",
  ],
  dash_databases_unknown: [
    "Henüz listelenmedi",
    "Not listed yet",
  ],
  dash_tables: ["Keşfedilen tablolar ve görünümler", "Discovered tables and views"],
  dash_tables_note: ["Şu anda yüklü tablo ve görünümler", "Tables and views currently loaded"],
  dash_pending: ["Bekleyen onaylar", "Pending approvals"],
  dash_pending_note: [
    "İnceleme bekleyen hassas alanlar",
    "Detected sensitive fields awaiting review",
  ],
  dash_pending_empty: [
    "Onay listesi için önce keşif ve sınıflandırma çalıştırın",
    "Run discovery and classification to create a review queue",
  ],
  dash_open_approval: ["Onay Merkezi'ni aç →", "Open Approval Center →"],
  dash_anonymization: ["Anonimleştirme", "Anonymization"],
  dash_anonymization_note: [
    "Onaylanan sütun: {n}",
    "Approved columns: {n}",
  ],
  dash_anonymization_empty: [
    "Yürütme durumunu ve geçmişi kontrol edin",
    "Check the execution status and history",
  ],
  dash_open_execution: [
    "Yürütme durumunu ve geçmişi aç →",
    "Open execution status and history →",
  ],
  dash_workflow: ["Anonimleştirme iş akışı", "Anonymization workflow"],
  dash_workflow_note: [
    "Bir adıma tıklayarak yapıldığı yere gidin.",
    "Click a step to go to where it is done.",
  ],
  dash_open_workflow: ["Tüm iş akışını görüntüle →", "View full workflow →"],
  dash_tables_unknown: ["Henüz keşif yapılmadı", "No discovery yet"],
  dash_next_step: ["Sıradaki: {step}", "Next: {step}"],
  step_done: ["Tamamlandı", "Done"],
  step_next: ["Sıradaki adım", "Next step"],
  step_waiting: ["Bekliyor", "Waiting"],
  step_place: ["Yer: {place}", "Where: {place}"],
  step_by_admin: ["Bu adımı yönetici yapar", "Done by an administrator"],
  step_connect_help: [
    "SQL Server bilgilerini girip bağlantıyı test edin.",
    "Enter the SQL Server details and test the connection.",
  ],
  step_discover_help: [
    "Bir veritabanı seçip şema keşfini çalıştırın.",
    "Select a database and run schema discovery.",
  ],
  step_classify_help: [
    "Tümünü sınıflandır düğmesiyle hassas sütunları buldurun.",
    "Use Classify all to find the sensitive columns.",
  ],
  step_approve_help: [
    "Her sütun için önerilen yöntemi onaylayın, değiştirin veya reddedin.",
    "Approve, change or reject the suggested strategy for each column.",
  ],
  step_backup_help: [
    "Veritabanının doğrulanmış bir yedeğini alın. Yedek olmadan güncelleme yapılamaz.",
    "Create a verified backup of the database. Updates are not possible without one.",
  ],
  step_anonymize_help: [
    "Planı kontrol edin, ardından güncellemeyi uygulayın.",
    "Check the plan, then apply the update.",
  ],
  step_discover_amount: ["{tables} tablo, {columns} sütun", "Tables: {tables}, columns: {columns}"],
  step_classify_amount: [
    "{total} sütundan {n} tanesi sınıflandırıldı",
    "{n} of {total} columns classified",
  ],
  step_approve_amount: [
    "Onaylanan: {approved}, bekleyen: {pending}",
    "Approved: {approved}, pending: {pending}",
  ],
  history_title: ["Geçmiş", "History"],
  history_note: ["Son 50 işiniz · salt okunur", "Your last 50 jobs · read-only"],
  history_note_admin: [
    "Tüm kullanıcıların son 50 işi · salt okunur",
    "The last 50 jobs of all users · read-only",
  ],
  history_empty: [
    "Henüz iş yok. Şema keşfi çalıştırdığınızda burada görünür.",
    "No jobs yet. They appear here once you run schema discovery.",
  ],
  history_started: ["Başlangıç", "Started"],
  history_approved: ["Onaylanan sütun", "Approved columns"],
  history_none: ["Uygulanmadı", "Not applied"],
  history_applied: ["Anonimleştirildi", "Anonymized"],
  history_failed: ["Başarısız", "Failed"],
  history_restored: ["Yedekten geri yüklendi", "Restored from backup"],
  manual_phase: ["Elle tutulan aşama kaydı", "Manually kept phase"],
  manual_phase_note: [
    "Bu kayıt ekip içi bir nottur. Aşamayı değiştirmek hiçbir işlemi başlatmaz; gerçek durum yukarıdaki adımlardadır.",
    "This is a note for the team. Changing the phase starts nothing; the steps above show the real state.",
  ],
  step_connect: ["Bağlan", "Connect"],
  step_discover: ["Keşfet", "Discover"],
  step_classify: ["Sınıflandır", "Classify"],
  step_approve: ["Onayla", "Approve"],
  step_backup: ["Yedekle", "Backup"],
  step_anonymize: ["Anonimleştir", "Anonymize"],

  // --------------------------------------------------- Connection, discovery
  target_title: ["Hedef", "Target"],
  target_note: [
    "Test amaçlı bir MSSQL Server'a bağlanın. Bilgileriniz yalnızca her istekle gönderilir, kaydedilmez.",
    "Connect to a disposable MSSQL Server. Credentials are sent per request and never stored.",
  ],
  target_not_set: ["Bağlantı ayarlanmadı", "Connection not set"],
  host: ["Sunucu", "Host"],
  port: ["Port", "Port"],
  database: ["Veritabanı", "Database"],
  database_optional: ["Veritabanı (isteğe bağlı)", "Database (optional)"],
  database_placeholder: ["listelemek için boş bırakın", "leave empty to list on the server"],
  test_connection: ["Bağlantıyı test et", "Test connection"],
  testing: ["Test ediliyor…", "Testing…"],
  list_databases: ["Veritabanlarını listele", "List databases"],
  listing: ["Listeleniyor…", "Listing…"],
  host_invalid: [
    "Sunucu adresi geçersiz. Yalnızca adı veya IP adresini yazın (örneğin mssql veya 10.0.0.5).",
    "The host is not valid. Enter only a name or an IP address (for example mssql or 10.0.0.5).",
  ],
  port_invalid: [
    "Port 1 ile 65535 arasında bir tam sayı olmalı.",
    "The port must be a whole number from 1 to 65535.",
  ],
  connection_missing: ["Devam etmek için doldurun: {fields}.", "To continue, fill in: {fields}."],
  connection_fix: ["Devam etmek için hatalı alanı düzeltin.", "To continue, correct the invalid field."],
  windows_auth_note: [
    "Bu sunucu Windows kimlik doğrulaması kullanır; kullanıcı adı ve şifre gerekmez.",
    "This server uses Windows authentication; no username or password is needed.",
  ],
  databases_not_listed: [
    "Önce listeleyin veya adı yukarıya yazın.",
    "List them first, or type the name above.",
  ],
  databases_none: [
    "Bu sunucuda erişebildiğiniz veritabanı bulunamadı.",
    "No databases you can access were found on this server.",
  ],
  discovery_needs_connection: [
    "Önce yukarıdaki bağlantı bilgilerini tamamlayın.",
    "Complete the connection details above first.",
  ],
  discovery_needs_password: [
    "Önce SQL Server şifresini girin.",
    "Enter the SQL Server password first.",
  ],
  discovery_needs_database: ["Önce bir veritabanı seçin.", "Select a database first."],
  schema_filter_note: [
    "Yalnızca gösterilen tabloları süzer; keşif tüm şemaları tarar.",
    "Only filters the tables shown; discovery reads all schemas.",
  ],
  server_changed: ["değiştirildi", "changed"],
  server_selected_note: [
    "{name} seçildi. Şifreyi girip bağlantıyı test edin.",
    "{name} is selected. Enter the password and test the connection.",
  ],
  password_required_test: [
    "Bağlantıyı test etmek için SQL Server şifresini girin.",
    "Enter the SQL Server password to test the connection.",
  ],
  password_required_list: [
    "Veritabanlarını listelemek için SQL Server şifresini girin.",
    "Enter the SQL Server password to list databases.",
  ],
  discovery_title: ["Keşif", "Discovery"],
  discovery_note: [
    "Veritabanlarına ve şemalara göz atın, ardından salt okunur şema keşfini çalıştırın.",
    "Browse databases and schemas, then run a read-only schema discovery.",
  ],
  pick_one: ["— seçin —", "— pick one —"],
  schema: ["Şema", "Schema"],
  all_schemas: ["— tüm kullanıcı şemaları —", "— all user schemas —"],
  list_schemas: ["Şemaları listele", "List schemas"],
  loading_schemas: ["Şemalar yükleniyor…", "Loading schemas…"],
  run_discovery: ["Şema keşfini çalıştır", "Run schema discovery"],
  discovering: ["Keşfediliyor…", "Discovering…"],
  discovered_count: ["Keşfedilen nesne: {n}", "Discovered objects: {n}"],

  // ------------------------------------------------------------------ Schema
  column: ["Sütun", "Column"],
  table: ["Tablo", "Table"],
  schema_none: ["Bu iş için tablo bulunamadı.", "No tables were discovered for this job."],
  schema_run_first: [
    "Şema bilgilerini görmek için önce keşif çalıştırın.",
    "Run a discovery to see the schema.",
  ],
  schema_table_count: ["Tablo: {n}", "Tables: {n}"],
  schema_expand: ["Ayrıntı için satıra tıklayın", "Click a row to expand"],
  classify_all: ["Tümünü sınıflandır", "Classify all"],
  classify_again: ["Yeniden sınıflandır", "Classify again"],
  classifying: ["Sınıflandırılıyor…", "Classifying…"],
  classify_columns: ["Sütunları sınıflandır", "Classify columns"],
  classify_summary: [
    "{total} sütun · {sensitive} hassas · {other} hassas değil veya bilinmiyor",
    "{total} columns · {sensitive} sensitive · {other} non-sensitive or unknown",
  ],
  classification: ["Sınıflandırma", "Classification"],
  classification_none: ["Henüz sınıflandırma sonucu yok.", "No classification results yet."],
  classification_ok: ["başarılı: {n}", "succeeded: {n}"],
  classification_bad: ["başarısız: {n}", "failed: {n}"],
  classification_row_failed: ["Bu sütun sınıflandırılamadı.", "This column could not be classified."],
  sensitivity: ["Hassasiyet", "Sensitivity"],
  confidence: ["Güven", "Confidence"],
  strategy: ["Yöntem", "Strategy"],
  reasoning: ["Gerekçe", "Reasoning"],
  col_type: ["Tür", "Type"],
  col_null: ["Boş değer", "Null"],
  col_flags: ["Anahtar", "Keys"],
  col_default: ["Varsayılan", "Default"],
  nullable: ["boş olabilir", "null"],
  not_null: ["zorunlu", "not null"],
  short_columns: ["sütun", "columns"],
  short_fk: ["yabancı anahtar", "foreign keys"],
  short_indexes: ["dizin", "indexes"],
  short_constraints: ["kısıtlama", "constraints"],
  foreign_keys: ["Yabancı anahtarlar", "Foreign keys"],
  indexes: ["Dizinler (birincil olmayan)", "Indexes (non-primary)"],
  constraints: ["Kısıtlamalar", "Constraints"],
  object_table: ["Tablo", "Table"],
  object_view: ["Görünüm", "View"],
  sample_rows: ["{n} satır örnekle", "Sample {n} rows"],
  sample_limit: ["değer başına en fazla {n} bayt", "at most {n} bytes per value"],
  sample: ["Örnek", "Sample"],
  sample_row_count: ["satır: {n}", "rows: {n}"],
  sample_cached: ["önbellekten", "cached"],
  sample_fresh: ["yeni", "fresh"],
  sample_truncated_note: ["⏷ kısaltılmış değerin özgün boyutu (bayt)", "⏷ original size of a shortened value (bytes)"],
  sample_error: ["Örnekleme hatası: {error}", "Sampling error: {error}"],

  // ---------------------------------------------------------------- Approval
  approval_run_first: [
    "Onay bekleyen sütunları görmek için önce bir veritabanında şema keşfi, ardından sınıflandırma çalıştırın.",
    "To see columns waiting for approval, first run schema discovery on a database, then classification.",
  ],
  approval_pending_count: ["Bekleyen: {n}", "Pending: {n}"],
  approval_show_decided: ["Karar verilenleri göster ({n})", "Show decided ({n})"],
  approval_hide_decided: ["Karar verilenleri gizle ({n})", "Hide decided ({n})"],
  approval_nothing_pending: [
    "Onay bekleyen sütun yok. Sütunlar sınıflandırıldıktan sonra burada görünür.",
    "No columns are waiting for approval. Columns appear here after they are classified.",
  ],
  approval_decided_title: ["Karar verilenler ({n})", "Decided ({n})"],
  approval_identity: [
    "Onaylayan kişi, giriş yapan kullanıcıdır.",
    "The approver is the signed-in user.",
  ],
  comment: ["Yorum", "Comment"],
  decision: ["Karar", "Decision"],
  decided_at: ["Tarih", "When"],
  act_approve: ["Onayla", "Approve"],
  act_override: ["Değiştir", "Override"],
  act_reject: ["Reddet", "Reject"],
  act_exclude: ["Hariç tut", "Exclude"],
  decision_approve: ["Onaylandı", "Approved"],
  decision_override: ["Yöntem değiştirilerek onaylandı", "Approved with another strategy"],
  decision_reject: ["Reddedildi", "Rejected"],
  decision_exclude: ["Hariç tutuldu", "Excluded"],

  // ------------------------------------------------------------------ Backup
  no_database_selected: ["veritabanı seçilmedi", "no database selected"],
  backup_summary: [
    "Veritabanı başına en yeni {n} yedek saklanır; yeni yedek alınınca daha eskiler silinir.",
    "The newest {n} backups per database are kept; older ones are deleted when a new backup is made.",
  ],
  backup_keep: ["Saklanacak yedek", "Backups to keep"],
  backup_keep_invalid: [
    "1 ile 1000 arasında bir tam sayı girin.",
    "Enter a whole number from 1 to 1000.",
  ],
  backup_summary_default: [
    "Sunucudaki saklama ayarı kullanılır; yeni yedek alınınca daha eskiler silinir.",
    "The server's own setting is used; older backups are deleted when a new one is made.",
  ],
  backup_run: ["Yedek al", "Run backup"],
  backup_running: ["Yedekleniyor…", "Backing up…"],
  backup_last: ["Son yedek", "Last backup"],
  backup_size_unknown: ["boyut bilinmiyor", "size unavailable"],
  backup_verified: ["doğrulandı", "verified"],
  backup_not_verified: ["doğrulanmadı", "not verified"],
  backup_kept: ["saklanan: {n}", "kept: {n}"],
  backup_restore_title: ["Doğrulanmış yedekten geri yükle", "Restore from a verified backup"],
  backup_restore_pick: ["— geri yüklenecek yedeği seçin —", "— select a verified backup to restore —"],
  backup_restore: ["Geri yükle", "Restore"],
  backup_restoring: ["Geri yükleniyor…", "Restoring…"],
  backup_restore_confirm: [
    "[{db}] veritabanı yedekten geri yüklensin mi? Mevcut verilerin üzerine yazılır.",
    "Restore database [{db}] from the backup? This overwrites the current data.",
  ],
  backup_restored: ["[{db}] veritabanı yedekten geri yüklendi.", "Database [{db}] was restored from the backup."],
  backup_no_database: ["Veritabanı seçilmedi", "No database selected"],
  backup_pick_database: [
    "Yedekleri görmek ve yedek almak için önce Keşif bölümünden bir veritabanı seçin.",
    "Select a database in Discovery first to see and create backups.",
  ],
  backup_list_failed: [
    "Yedek listesi yüklenemedi. Bu, yedek olmadığı anlamına gelmez.",
    "The backup list could not be loaded. This does not mean there are no backups.",
  ],
  backup_none: ["{db} için henüz yedek yok.", "No backups yet for {db}."],
  backup_dir: ["Yedek klasörü:", "Backup folder:"],
  backup_dir_note: [
    "(BACKUP_DIR ve BACKUP_KEEP ayarlarıyla değiştirilir)",
    "(set with BACKUP_DIR and BACKUP_KEEP)",
  ],
  file: ["Dosya", "File"],
  size: ["Boyut", "Size"],
  state: ["Durum", "State"],
  created: ["Oluşturulma", "Created"],
  job: ["İş", "Job"],

  // --------------------------------------------------------------- Execution
  execution_run_first: [
    "Güncelleme planı oluşturmak için önce bir veritabanında şema keşfi çalıştırın, sütunları sınıflandırın ve onaylayın.",
    "To create an update plan, first run schema discovery on a database, then classify and approve its columns.",
  ],
  plan_run: ["Plan oluştur (deneme)", "Plan (dry run)"],
  planning: ["Planlanıyor…", "Planning…"],
  dry_run: ["DENEME", "DRY RUN"],
  applied: ["UYGULANDI", "APPLIED"],
  rows_touched: ["etkilenen satır: {n}", "rows affected: {n}"],
  plan_title: ["Plan · sütun: {n}", "Plan · columns: {n}"],
  result_title: ["Sonuç · sütun: {n}", "Result · columns: {n}"],
  rows: ["Satır", "Rows"],
  batches: ["Parti", "Batches"],
  duration: ["Süre", "Duration"],
  milliseconds: ["{n} ms", "{n} ms"],
  apply_title: ["Uygula (gerçek veri)", "Apply (live data)"],
  apply_admin_only: [
    "Güncellemeyi yalnızca yöneticiler uygulayabilir. Yukarıdan deneme planı oluşturabilirsiniz.",
    "Only administrators can apply an update. You can still create a dry-run plan above.",
  ],
  apply_backup: ["Doğrulanmış yedek", "Verified backup"],
  apply_backup_pick: ["— doğrulanmış bir yedek seçin —", "— select a verified backup —"],
  apply_phrase: ["MASKELE VE GÜNCELLE", "MASK AND UPDATE"],
  apply_phrase_label: ["Onaylamak için {phrase} yazın", "Type {phrase} to confirm"],
  apply: ["Uygula (geri alınamaz)", "Apply (irreversible)"],
  applying: ["Uygulanıyor…", "Applying…"],

  // ------------------------------------------------------------------- Audit
  audit_count: ["{n} kayıt · kayıtlar değiştirilemez", "{n} events · append-only"],
  audit_append_only: ["Kayıtlar değiştirilemez", "Append-only"],
  audit_scope: ["Kapsam", "Scope"],
  audit_no_job: ["Şu anda açık bir iş yok.", "There is no open job."],
  audit_from: ["Başlangıç tarihi", "From date"],
  audit_to: ["Bitiş tarihi", "To date"],
  audit_wrong_range: [
    "Başlangıç tarihi bitiş tarihinden sonra olamaz.",
    "The from date cannot be after the to date.",
  ],
  audit_clear_filters: ["Filtreleri temizle", "Clear filters"],
  audit_no_match: ["Bu filtrelere uyan kayıt yok.", "No events match these filters."],
  audit_pages: ["Sayfalar", "Pages"],
  audit_range: ["{from}–{to} / {total} kayıt", "{from}–{to} of {total} events"],
  audit_previous: ["← Önceki", "← Previous"],
  audit_next: ["Sonraki →", "Next →"],
  audit_code: ["İşlem kodu", "Event code"],
  audit_time_utc: ["Zaman (UTC)", "Time (UTC)"],
  audit_this_job: ["Bu iş", "This job"],
  audit_all: ["Tümü", "All"],
  audit_time: ["Tarih ve saat", "Date and time"],
  audit_event: ["İşlem", "Event"],
  audit_outcome: ["Sonuç", "Outcome"],
  audit_details: ["Ayrıntılar", "Details"],
  audit_none: ["Henüz denetim kaydı yok.", "No audit events yet."],

  // ---------------------------------------------------------------- Workflow
  workflow_run_first: [
    "Başlamak için ilk adımı seçin. Sonraki adımlar sırayla açılır.",
    "Choose the first step to begin. The following steps come in order.",
  ],
  workflow_phase: ["Aşama", "Phase"],
  workflow_updated: ["güncellendi: {time}", "updated: {time}"],
  workflow_stale: [
    "onay süresi aşıldı",
    "approval overdue",
  ],
  workflow_target: ["Hedef", "Target"],
  workflow_advance: ["Sonraki aşama", "Advance to"],
  workflow_terminal: ["Son aşama; başka geçiş yok.", "Final phase; no further transitions."],

  // ---------------------------------------------------------------- Settings
  settings_note: [
    "Salt okunur · .env dosyasından ayarlanır",
    "Read-only · configured in the .env file",
  ],
  settings_key: ["Ayar", "Setting"],
  settings_value: ["Değer", "Value"],
  settings_llm: ["Yapay zeka sağlayıcısı", "AI provider"],
  settings_model: ["Ollama modeli", "Ollama model"],
  settings_url: ["Ollama adresi", "Ollama address"],
  settings_backup_dir: ["Yedek klasörü", "Backup folder"],
  settings_backup_keep: ["Saklanacak yedek sayısı", "Backups to keep"],
  settings_backup_keep_value: ["Veritabanı başına {n} yedek", "{n} backups per database"],
  settings_batch: ["Güvenli güncelleme parti boyutu", "Safe update batch size"],
  settings_batch_value: ["{n} satır", "{n} rows"],
  settings_encryption: ["Şifreleme anahtarı tanımlı", "Encryption key configured"],
  settings_edit: [
    "Bu değerleri değiştirmek için {file} dosyasını düzenleyip API'yi yeniden başlatın.",
    "To change these values, edit {file} and restart the API.",
  ],

  // ----------------------------------------------------------------- Servers
  servers_count: ["{n} kayıtlı sunucu", "{n} registered servers"],
  servers_admin_note: [
    "Ekleyin, düzenleyin veya silin; bağlantıyı Sına ile kontrol edin",
    "Add, edit or delete; use Probe to check connectivity",
  ],
  servers_user_note: [
    "Bağlantı formunu doldurmak için bir sunucu seçin",
    "Select a server to fill in the connection form",
  ],
  server_form_incomplete: [
    "Kaydetmek için zorunlu alanları doğru doldurun.",
    "Fill in the required fields correctly to save.",
  ],
  server_name_too_long: [
    "Ad en fazla 128 karakter olabilir.",
    "The name can be at most 128 characters.",
  ],
  server_selected_windows: [
    "{name} seçildi. Şimdi bağlantıyı test edin.",
    "{name} is selected. Now test the connection.",
  ],
  server_new: ["Yeni sunucu", "New server"],
  server_edit: ["Sunucuyu düzenle", "Edit server"],
  servers_empty_admin: [
    "Henüz sunucu yok. Eklemek için Yeni sunucu düğmesine tıklayın.",
    "No servers yet. Click New server to add one.",
  ],
  servers_empty_user: [
    "Henüz kayıtlı sunucu yok. Sunucuları yönetici ekler.",
    "No servers yet. An administrator adds servers.",
  ],
  name: ["Ad", "Name"],
  auth: ["Kimlik doğrulama", "Authentication"],
  auth_sql: ["SQL Server", "SQL Server"],
  auth_windows: ["Windows", "Windows"],
  actions: ["İşlemler", "Actions"],
  server_use: ["Kullan", "Use"],
  server_active: ["Seçili", "Active"],
  server_probe: ["Sına", "Probe"],
  edit: ["Düzenle", "Edit"],
  delete: ["Sil", "Delete"],
  save: ["Değişiklikleri kaydet", "Save changes"],
  saving: ["Kaydediliyor…", "Saving…"],
  create: ["Oluştur", "Create"],
  server_created: ["{name} oluşturuldu.", "{name} was created."],
  server_updated: ["{name} güncellendi.", "{name} was updated."],
  server_deleted: ["{name} silindi.", "{name} was deleted."],
  server_delete_confirm: ["{name} sunucusu silinsin mi?", "Delete server {name}?"],
  probe_title: ["Bağlantıyı sına · {name}", "Probe · {name}"],
  password_not_stored: ["Şifre (kaydedilmez)", "Password (not stored)"],
  probe_run: ["Sınamayı başlat", "Run probe"],
  probing: ["Sınanıyor…", "Probing…"],
  probe_ok: ["Sunucuya ulaşıldı.", "The server is reachable."],
  probe_databases: ["Veritabanları: {list}", "Databases: {list}"],

  // ------------------------------------------------------------------- Users
  users_note: [
    "Hesapları görüntüleyin, oluşturun ve unutulan şifreleri sıfırlayın",
    "View and create accounts, and reset forgotten passwords",
  ],
  users_create_title: ["Yeni kullanıcı", "New user"],
  users_create: ["Kullanıcı oluştur", "Create user"],
  users_creating: ["Oluşturuluyor…", "Creating…"],
  users_created: ["{name} oluşturuldu ({role}).", "{name} was created ({role})."],
  users_list: ["Mevcut kullanıcılar ({n})", "Existing users ({n})"],
  users_status: ["Durum", "Status"],
  users_active: ["Etkin", "Active"],
  users_inactive: ["Devre dışı", "Inactive"],
  users_reset: ["Şifre sıfırla", "Reset password"],
  users_reset_title: ["{name} için yeni şifre", "New password for {name}"],
  users_reset_note: [
    "Kullanıcı bu şifreyle yeniden giriş yapmalıdır. Şifreyi ona güvenli bir yoldan iletin.",
    "The user must sign in again with this password. Share it with them securely.",
  ],
  users_reset_save: ["Yeni şifreyi kaydet", "Save new password"],
  users_reset_done: ["{name} için şifre sıfırlandı.", "The password for {name} was reset."],
  new_password: ["Yeni şifre", "New password"],
  role: ["Rol", "Role"],
  role_user: ["Kullanıcı", "User"],
  role_admin: ["Yönetici", "Administrator"],
  role_user_note: [
    "Kullanıcı: keşif, sınıflandırma, onay ve deneme planı.",
    "User: discovery, classification, approval and dry-run plans.",
  ],
  role_admin_note: [
    "Yönetici: ek olarak güncelleme uygulama, yedekleme, geri yükleme, denetim günlüğü, sunucu ve kullanıcı yönetimi.",
    "Administrator: also applying updates, backup, restore, the audit log, and managing servers and users.",
  ],
} as const satisfies Record<string, readonly [string, string]>;

export type MessageKey = keyof typeof MESSAGES;

// Values that come from the API stay unchanged in requests; only their
// display text is translated. Unknown values are shown as they are.
const LABELS: Record<string, Record<string, readonly [string, string]>> = {
  sensitivity: {
    Name: ["Ad", "Name"],
    Email: ["E-posta", "Email"],
    Phone: ["Telefon", "Phone"],
    Address: ["Adres", "Address"],
    "National ID": ["Kimlik numarası", "National ID"],
    Passport: ["Pasaport", "Passport"],
    IBAN: ["IBAN", "IBAN"],
    "Credit Card": ["Kredi kartı", "Credit Card"],
    Salary: ["Maaş", "Salary"],
    "Birth Date": ["Doğum tarihi", "Birth Date"],
    "Company Name": ["Şirket adı", "Company Name"],
    "Non Sensitive": ["Hassas değil", "Non Sensitive"],
    Unknown: ["Bilinmiyor", "Unknown"],
  },
  strategy: {
    "Fake Name": ["Sahte ad", "Fake Name"],
    "Fake Email": ["Sahte e-posta", "Fake Email"],
    "Masked Phone": ["Maskeli telefon", "Masked Phone"],
    Hash: ["Özet (hash)", "Hash"],
    Tokenization: ["Belirteçleme", "Tokenization"],
    "Random Replacement": ["Rastgele değiştirme", "Random Replacement"],
    "Preserve Format": ["Biçimi koruma", "Preserve Format"],
    Null: ["Boş değer (NULL)", "Null"],
    "Custom Rule": ["Özel kural", "Custom Rule"],
    "LLM Anonymize": ["Yapay zeka ile anonimleştirme", "LLM Anonymize"],
  },
  phase: {
    pending: ["Bekliyor", "Pending"],
    discovery: ["Keşif", "Discovery"],
    schema_discovery: ["Şema keşfi", "Schema discovery"],
    schema: ["Şema", "Schema"],
    sample: ["Örnekleme", "Sampling"],
    classify: ["Sınıflandırma", "Classification"],
    waiting_for_approval: ["Onay bekliyor", "Waiting for approval"],
    ready_for_backup: ["Yedeklemeye hazır", "Ready for backup"],
    backup: ["Yedekleme", "Backup"],
    mask: ["Maskeleme", "Masking"],
    update: ["Güncelleme", "Update"],
    audit: ["Denetim", "Audit"],
    completed: ["Tamamlandı", "Completed"],
    failed: ["Başarısız", "Failed"],
  },
  outcome: {
    success: ["Başarılı", "Success"],
    ok: ["Tamamlandı", "Completed"],
    failure: ["Başarısız", "Failure"],
    started: ["Başladı", "Started"],
    excluded: ["Hariç tutuldu", "Excluded"],
    dry_run: ["Deneme", "Dry run"],
  },
  event: {
    "auth.login": ["Giriş", "Sign-in"],
    "auth.user_create": ["Kullanıcı oluşturma", "User created"],
    "auth.user_register": ["Kayıt", "Registration"],
    "auth.password_reset": ["Şifre sıfırlama", "Password reset"],
    "approval.approve": ["Sütun onayı", "Column approved"],
    "approval.override": ["Yöntem değişikliği", "Strategy changed"],
    "approval.reject": ["Sütun reddi", "Column rejected"],
    "backup.complete": ["Yedek alındı", "Backup completed"],
    "backup.failed": ["Yedek alınamadı", "Backup failed"],
    "classification.column.complete": ["Sütun sınıflandırma", "Column classified"],
    "rollback.start": ["Geri yükleme başladı", "Restore started"],
    "rollback.complete": ["Geri yükleme tamamlandı", "Restore completed"],
    "rollback.failed": ["Geri yükleme başarısız", "Restore failed"],
    "safe_update.backup_gate": ["Güncelleme yedek kontrolü", "Update backup check"],
    "safe_update.plan": ["Güncelleme planı", "Update plan"],
    "safe_update.start": ["Güncelleme başladı", "Update started"],
    "safe_update.complete": ["Güncelleme tamamlandı", "Update completed"],
    "safe_update.error": ["Güncelleme hatası", "Update error"],
    "safe_update.rollback": ["Güncelleme geri alındı", "Update rolled back"],
    "schema.discover.start": ["Şema keşfi başladı", "Schema discovery started"],
    "schema.discover.complete": ["Şema keşfi tamamlandı", "Schema discovery completed"],
    "schema.discover.cached": ["Şema keşfi (önbellekten)", "Schema discovery (cached)"],
  },
};

// ------------------------------------------------------------ Current language

const STORAGE_KEY = "anonymizer.lang";

function storedLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "tr";
  } catch {
    return "tr"; // storage can be blocked by the browser
  }
}

let lang: Lang = storedLang();
const listeners = new Set<() => void>();

/** Keep ``<html lang>`` right: screen readers and Turkish i/İ depend on it. */
function applyToDocument(): void {
  document.documentElement.lang = lang;
}

export function getLang(): Lang {
  return lang;
}

export function setLang(next: Lang): void {
  if (next === lang) return;
  lang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // The choice still applies until the page is closed.
  }
  applyToDocument();
  listeners.forEach((notify) => notify());
}

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ------------------------------------------------------------------- Lookups

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const text: string = MESSAGES[key][lang === "tr" ? 0 : 1];
  return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

export function isMessageKey(value: unknown): value is MessageKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(MESSAGES, value);
}

export function label(
  group: "sensitivity" | "strategy" | "phase" | "outcome" | "event",
  value: string,
): string {
  const entry = LABELS[group][value];
  return entry ? entry[lang === "tr" ? 0 : 1] : value;
}

export function roleLabel(role: string): string {
  return role === "admin" ? t("role_admin") : role === "user" ? t("role_user") : role;
}

export function objectTypeLabel(type: string): string {
  return type.toUpperCase() === "VIEW" ? t("object_view") : t("object_table");
}

export function formatDateTime(value: string): string {
  // The API sends UTC. SQLite drops the zone, and the browser would then
  // read the time as local, so add it back when it is missing.
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const date = new Date(hasZone || !value.includes("T") ? value : `${value}Z`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB");
}

/** The viewer's time zone as an offset, for example ``UTC+3``. */
export function timeZoneLabel(): string {
  const minutes = -new Date().getTimezoneOffset();
  if (minutes === 0) return "UTC";
  const rest = Math.abs(minutes) % 60;
  const hours = Math.floor(Math.abs(minutes) / 60);
  return `UTC${minutes > 0 ? "+" : "−"}${hours}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`;
}

applyToDocument();
