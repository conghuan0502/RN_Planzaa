import { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  Alert,
  ActivityIndicator,
  TextInput
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { authStyles } from '../../styles/auth';

interface LoginFormData {
  email: string;
  password: string;
}

// Validation functions
const validateEmail = (email: string): string => {
  if (!email) return 'Email is required';
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) return 'Please enter a valid email address';
  return '';
};

const validatePassword = (password: string): string => {
  if (!password) return 'Password is required';
  return '';
};

export default function Login() {
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
  });
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { signIn, isLoading, error } = useAuth();

  const handleUpdate = useCallback((updates: Partial<LoginFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
    // Clear errors for updated fields
    const newErrors = { ...errors };
    Object.keys(updates).forEach(key => {
      delete newErrors[key];
    });
    setErrors(newErrors);
  }, [errors]);

  const validateForm = useCallback((): boolean => {
    const emailError = validateEmail(formData.email);
    const passwordError = validatePassword(formData.password);

    const newErrors = {
      email: emailError,
      password: passwordError,
    };

    setErrors(newErrors);
    return !emailError && !passwordError;
  }, [formData]);

  const handleSignIn = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    try {
      await signIn({
        email: formData.email,
        password: formData.password,
      });
    } catch (error) {
      // Error is already handled by the useAuth hook
      console.error('Login error:', error);
    }
  }, [formData, signIn, validateForm]);

  const handleForgotPassword = useCallback(() => {
    router.push('/(auth)/forgot-password');
  }, []);

  const handleSignUp = useCallback(() => {
    router.push('/(auth)/signup');
  }, []);

  const handleTestConnection = useCallback(() => {
    router.push('/connection-test');
  }, []);

  const handleApiStatus = useCallback(() => {
    router.push('/api-status');
  }, []);

  return (
    <SafeAreaView style={authStyles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={authStyles.keyboardAvoid}
      >
        <View style={authStyles.header}>
          <TouchableOpacity onPress={() => router.back()} style={authStyles.backButton}>
            <Text style={authStyles.backIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={authStyles.title}>Welcome Back</Text>
        </View>

        <ScrollView
          style={authStyles.scrollView}
          contentContainerStyle={authStyles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={authStyles.content}>
            <Text style={authStyles.subtitle}>Sign in to your account</Text>

            <View style={authStyles.form}>
              <View style={authStyles.inputGroup}>
                <Text style={authStyles.inputLabel}>Email Address</Text>
                <TextInput
                  style={[authStyles.input, errors.email && authStyles.inputError]}
                  placeholder="Enter your email"
                  placeholderTextColor="#71717a"
                  value={formData.email}
                  onChangeText={(text) => handleUpdate({ email: text })}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  editable={!isLoading}
                />
                {errors.email && <Text style={authStyles.errorText}>{errors.email}</Text>}
              </View>

              <View style={authStyles.inputGroup}>
                <Text style={authStyles.inputLabel}>Password</Text>
                <View style={authStyles.inputWrapper}>
                  <TextInput
                    style={[authStyles.input, authStyles.inputWithToggle, errors.password && authStyles.inputError]}
                    placeholder="Enter your password"
                    placeholderTextColor="#71717a"
                    value={formData.password}
                    onChangeText={(text) => handleUpdate({ password: text })}
                    secureTextEntry={!isPasswordVisible}
                    autoCapitalize="none"
                    autoComplete="password"
                    editable={!isLoading}
                  />
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
                    onPress={() => setIsPasswordVisible((v) => !v)}
                    style={authStyles.inputToggle}
                  >
                    <FontAwesome5
                      name={isPasswordVisible ? 'eye-slash' : 'eye'}
                      size={18}
                      color="#9ca3af"
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && <Text style={authStyles.errorText}>{errors.password}</Text>}
              </View>

              <TouchableOpacity
                style={authStyles.linkButton}
                onPress={handleForgotPassword}
                disabled={isLoading}
              >
                <Text style={authStyles.linkText}>Forgot Password?</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[authStyles.primaryButton, isLoading && authStyles.buttonDisabled]}
                onPress={handleSignIn}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Text style={authStyles.primaryButtonText}>Sign In</Text>
                )}
              </TouchableOpacity>

              {error && (
                <View style={authStyles.errorContainer}>
                  <Text style={authStyles.errorMessage}>{error}</Text>
                </View>
              )}

              <TouchableOpacity
                style={authStyles.secondaryButton}
                onPress={handleTestConnection}
                disabled={isLoading}
              >
                <Text style={authStyles.secondaryButtonText}>Test API Connection</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={authStyles.secondaryButton}
                onPress={handleApiStatus}
                disabled={isLoading}
              >
                <Text style={authStyles.secondaryButtonText}>Check API Status</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        <View style={authStyles.footer}>
          <Text style={authStyles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={handleSignUp}>
            <Text style={authStyles.footerLink}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

 