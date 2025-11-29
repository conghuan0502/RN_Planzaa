import { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  TextInput,
  Animated
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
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
  const { signIn, isLoading } = useAuth();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;

  // Initialize animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Debug: Log isLoading changes
  useEffect(() => {
    console.log('🔘 Login Screen: isLoading changed to', isLoading);
  }, [isLoading]);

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
      await signIn(formData.email, formData.password);
      console.log('✅ Login successful, waiting for navigation...');
      // Navigation is handled by RootLayoutNav useEffect
    } catch (error) {
      console.error('❌ Login error:', error);
      Alert.alert('Login Failed', error instanceof Error ? error.message : 'An error occurred');
    }
  }, [formData, signIn, validateForm]);

  const handleForgotPassword = useCallback(() => {
    router.push('/(auth)/forgot-password');
  }, []);

  const handleSignUp = useCallback(() => {
    router.push('/(auth)/signup');
  }, []);


  return (
    <SafeAreaView style={authStyles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={authStyles.keyboardAvoid}
      >
        <ScrollView
          style={authStyles.scrollView}
          contentContainerStyle={authStyles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              authStyles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Logo Section */}
            <Animated.View
              style={[
                authStyles.logoContainer,
                {
                  transform: [{ scale: logoScale }],
                },
              ]}
            >
              <View style={authStyles.logoCircle}>
                <FontAwesome5 name="calendar-alt" size={48} color="#3b82f6" />
              </View>
            </Animated.View>

            {/* Header Section */}
            <View style={authStyles.headerSection}>
              <Text style={authStyles.welcomeTitle}>Welcome Back</Text>
              <Text style={authStyles.welcomeSubtitle}>Sign in to continue to Planzaa</Text>
            </View>

            {/* Form Section */}
            <View style={authStyles.form}>
              <View style={authStyles.inputGroup}>
                <Text style={authStyles.inputLabel}>Email Address</Text>
                <View style={authStyles.inputContainer}>
                  <FontAwesome5
                    name="envelope"
                    size={16}
                    color="#71717a"
                    style={authStyles.inputIcon}
                  />
                  <TextInput
                    style={[authStyles.inputWithIcon, errors.email && authStyles.inputError]}
                    placeholder="Enter your email"
                    placeholderTextColor="#71717a"
                    value={formData.email}
                    onChangeText={(text) => handleUpdate({ email: text })}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    editable={!isLoading}
                  />
                </View>
                {errors.email && <Text style={authStyles.errorText}>{errors.email}</Text>}
              </View>

              <View style={authStyles.inputGroup}>
                <Text style={authStyles.inputLabel}>Password</Text>
                <View style={authStyles.inputContainer}>
                  <FontAwesome5
                    name="lock"
                    size={16}
                    color="#71717a"
                    style={authStyles.inputIcon}
                  />
                  <TextInput
                    style={[authStyles.inputWithIcon, authStyles.inputWithToggle, errors.password && authStyles.inputError]}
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
                      color="#71717a"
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
                  <>
                    <Text style={authStyles.primaryButtonText}>Sign In</Text>
                    <FontAwesome5 name="arrow-right" size={16} color="#ffffff" style={{ marginLeft: 8 }} />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>

        <Animated.View
          style={[
            authStyles.footer,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Text style={authStyles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={handleSignUp}>
            <Text style={authStyles.footerLink}>Sign up</Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

 