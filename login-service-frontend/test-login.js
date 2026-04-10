// Simple test to verify API connection
const testLogin = async () => {
  try {
    console.log('Testing login API...');
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyCode: 'ONE',
        account: 'test@example.com',
        password: 'test123'
      })
    });
    
    console.log('Response status:', response.status);
    const data = await response.json();
    console.log('Response data:', data);
  } catch (error) {
    console.error('Test error:', error.message);
  }
};

testLogin();
