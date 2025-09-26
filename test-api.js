const axios = require('axios');

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000/api';

async function testApiConnection() {
  try {
    console.log('Testing API connection...');
    console.log('API Base URL:', API_BASE_URL);
    
    // Test basic connectivity
    const response = await axios.get(`${API_BASE_URL}/health`, {
      timeout: 5000
    });
    
    console.log('✅ API is reachable');
    console.log('Response:', response.data);
    
  } catch (error) {
    console.error('❌ API connection failed');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else if (error.request) {
      console.error('No response received. Check if the server is running.');
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Test registration endpoint
async function testRegistration() {
  try {
    console.log('\nTesting registration endpoint...');
    
    const testUser = {
      name: 'Test User',
      email: `test${Date.now()}@example.com`,
      password: 'TestPassword123!',
      dateOfBirth: '1990-01-15',
      phoneNumber: '1234567890'
    };
    
    const response = await axios.post(`${API_BASE_URL}/users/register`, testUser, {
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' }
    });
    
    console.log('✅ Registration successful');
    console.log('Response:', response.data);
    
    return response.data;
    
  } catch (error) {
    console.error('❌ Registration failed');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Test login endpoint
async function testLogin(email, password) {
  try {
    console.log('\nTesting login endpoint...');
    
    const credentials = {
      email: email,
      password: password
    };
    
    const response = await axios.post(`${API_BASE_URL}/users/login`, credentials, {
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' }
    });
    
    console.log('✅ Login successful');
    console.log('Token received:', !!response.data.token);
    
    return response.data.token;
    
  } catch (error) {
    console.error('❌ Login failed');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Test profile endpoint
async function testProfile(token) {
  try {
    console.log('\nTesting profile endpoint...');
    
    const response = await axios.get(`${API_BASE_URL}/users/profile`, {
      timeout: 10000,
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Profile retrieval successful');
    console.log('User data:', response.data);
    
  } catch (error) {
    console.error('❌ Profile retrieval failed');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
  }
}

// Run all tests
async function runAllTests() {
  console.log('🚀 Starting API Tests...\n');
  
  await testApiConnection();
  
  const registrationResult = await testRegistration();
  if (registrationResult && registrationResult.token) {
    const token = await testLogin(registrationResult.data.user.email, 'TestPassword123!');
    if (token) {
      await testProfile(token);
    }
  }
  
  console.log('\n🏁 API Tests completed');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runAllTests().catch(console.error);
}

module.exports = {
  testApiConnection,
  testRegistration,
  testLogin,
  testProfile,
  runAllTests
};
