// init-auth.js
// Initialize auth from URL parameters passed by the parent dashboard
// Must run BEFORE other scripts that depend on localStorage auth values

(function() {
  // Parse URL params from parent dashboard
  const params = new URLSearchParams(window.location.search);
  
  // Extract auth params
  const token = params.get('token');
  const email = params.get('email');
  const companyCode = params.get('companyCode');
  
  console.log('[init-auth] URL params:', { 
    token: token ? '***' : 'none', 
    email, 
    companyCode 
  });
  
  // Store auth context in localStorage for use by services
  if (token) {
    localStorage.setItem('access_token', token);
    console.log('[init-auth] Set access_token');
  }
  
  if (email) {
    localStorage.setItem('user_email', email);
    console.log('[init-auth] Set user_email:', email);
  }
  
  if (companyCode) {
    localStorage.setItem('company_code', companyCode);
    console.log('[init-auth] Set company_code:', companyCode);
  }
  
  // Also store in sessionStorage for quick access
  if (token) sessionStorage.setItem('access_token', token);
  if (email) sessionStorage.setItem('user_email', email);
  if (companyCode) sessionStorage.setItem('company_code', companyCode);
  
  console.log('[init-auth] Auth initialization complete');
})();
