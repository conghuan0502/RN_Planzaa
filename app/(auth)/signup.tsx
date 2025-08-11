import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TouchableOpacity } from 'react-native-gesture-handler';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

interface SignUpFormData {
  name: string;
  email: string;
  phoneNumber: string;
  birthDate: string; // formatted for display (YYYY-MM-DD)
  password: string;
  confirmPassword: string;
}

interface FieldErrors {
  name?: string;
  email?: string;
  phoneNumber?: string;
  birthDate?: string;
  password?: string;
  confirmPassword?: string;
}

function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function validateName(name: string): { isValid: boolean; error: string } {
  if (!name.trim()) return { isValid: false, error: 'Name is required' };
  // Letters with spaces, apostrophes, and hyphens. At least 2 characters
  const nameRegex = /^[A-Za-zÀ-ÖØ-öø-ÿ](?:[A-Za-zÀ-ÖØ-öø-ÿ\s'\-]){1,}$/;
  if (!nameRegex.test(name.trim())) {
    return { isValid: false, error: 'Please enter a valid full name' };
  }
  return { isValid: true, error: '' };
}

function validateEmail(email: string): { isValid: boolean; error: string } {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!email) return { isValid: false, error: 'Email is required' };
  if (!emailRegex.test(email)) return { isValid: false, error: 'Please enter a valid email address' };
  return { isValid: true, error: '' };
}

function validatePhone(phone: string): { isValid: boolean; error: string } {
  if (!phone.trim()) return { isValid: false, error: 'Phone number is required' };
  // Strip non-digits and validate 10-15 digits
  const digits = phone.replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(digits)) {
    return { isValid: false, error: 'Enter a valid phone number (10-15 digits)' };
  }
  return { isValid: true, error: '' };
}

function validateBirthDate(birthDate: string): { isValid: boolean; error: string } {
  if (!birthDate) return { isValid: false, error: 'Birth date is required' };
  // YYYY-MM-DD basic check
  const dateRegex = /^(\d{4})-(\d{2})-(\d{2})$/;
  const match = birthDate.match(dateRegex);
  if (!match) return { isValid: false, error: 'Use a valid date' };
  const date = new Date(birthDate);
  if (Number.isNaN(date.getTime())) return { isValid: false, error: 'Use a valid date' };
  const now = new Date();
  if (date > now) return { isValid: false, error: 'Birth date cannot be in the future' };
  return { isValid: true, error: '' };
}

function validatePassword(password: string): { isValid: boolean; error: string } {
  // 8-16 chars, at least one uppercase, lowercase, number, special
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>\/?]).{8,16}$/;
  if (!password) return { isValid: false, error: 'Password is required' };
  if (password.length < 8) return { isValid: false, error: 'Password must be at least 8 characters' };
  if (password.length > 16) return { isValid: false, error: 'Password must be no more than 16 characters' };
  if (!passwordRegex.test(password)) {
    return { isValid: false, error: 'Must include uppercase, lowercase, number, and special character' };
  }
  return { isValid: true, error: '' };
}

export default function SignUp() {
  const [formData, setFormData] = useState<SignUpFormData>({
    name: '',
    email: '',
    phoneNumber: '',
    birthDate: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const maximumBirthDate = useMemo(() => new Date(), []);

  const handleSignUp = async () => {
    // Validate all fields before submit
    const nameVal = validateName(formData.name);
    const emailVal = validateEmail(formData.email);
    const phoneVal = validatePhone(formData.phoneNumber);
    const birthVal = validateBirthDate(formData.birthDate);
    const passVal = validatePassword(formData.password);
    const confirmVal = formData.confirmPassword
      ? formData.confirmPassword === formData.password
        ? { isValid: true, error: '' }
        : { isValid: false, error: 'Passwords do not match' }
      : { isValid: false, error: 'Please confirm your password' };

    const nextErrors: FieldErrors = {
      name: nameVal.error,
      email: emailVal.error,
      phoneNumber: phoneVal.error,
      birthDate: birthVal.error,
      password: passVal.error,
      confirmPassword: confirmVal.error,
    };
    setErrors(nextErrors);
    const hasAnyError = Object.values(nextErrors).some(Boolean);
    if (hasAnyError) return;

    try {
      setIsLoading(true);
      // TODO: Implement actual signup logic here
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Navigate to the tabs home screen after successful signup
      router.replace('/(tabs)');
    } catch (error) {
      console.error('Sign up error:', error);
      // TODO: Show error message to user
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setIsDatePickerVisible(false);
    if (event.type === 'dismissed') return;
    if (selected) {
      const formatted = formatDateISO(selected);
      setFormData(prev => ({ ...prev, birthDate: formatted }));
      const validation = validateBirthDate(formatted);
      setErrors(prev => ({ ...prev, birthDate: validation.error }));
    }
  };

  const handleNameChange = (text: string) => {
    setFormData(prev => ({ ...prev, name: text }));
    const validation = validateName(text);
    setErrors(prev => ({ ...prev, name: validation.error }));
  };

  const handleEmailChange = (text: string) => {
    setFormData(prev => ({ ...prev, email: text }));
    const validation = validateEmail(text);
    setErrors(prev => ({ ...prev, email: validation.error }));
  };

  const handlePhoneChange = (text: string) => {
    setFormData(prev => ({ ...prev, phoneNumber: text }));
    const validation = validatePhone(text);
    setErrors(prev => ({ ...prev, phoneNumber: validation.error }));
  };

  const handlePasswordChange = (text: string) => {
    setFormData(prev => ({ ...prev, password: text }));
    const validation = validatePassword(text);
    setErrors(prev => ({ ...prev, password: validation.error }));
    // Also re-validate confirm password on password change
    const confirmValidation = formData.confirmPassword
      ? text === formData.confirmPassword
        ? ''
        : 'Passwords do not match'
      : '';
    setErrors(prev => ({ ...prev, confirmPassword: confirmValidation }));
  };

  const handleConfirmPasswordChange = (text: string) => {
    setFormData(prev => ({ ...prev, confirmPassword: text }));
    const validation = text
      ? text === formData.password
        ? ''
        : 'Passwords do not match'
      : 'Please confirm your password';
    setErrors(prev => ({ ...prev, confirmPassword: validation }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoid}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Sign Up</Text>
        </View>

        <View style={styles.form}>
          <View>
            <TextInput
            style={[styles.input, errors.name ? styles.inputError : null]}
            placeholder="Name"
            placeholderTextColor="#71717a"
            value={formData.name}
            onChangeText={handleNameChange}
            autoCapitalize="words"
            autoComplete="name"
            editable={!isLoading}
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
          </View>

          <View>
            <TextInput
            style={[styles.input, errors.email ? styles.inputError : null]}
            placeholder="Email"
            placeholderTextColor="#71717a"
            value={formData.email}
            onChangeText={handleEmailChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!isLoading}
            />
            {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
          </View>

          <View>
            <TextInput
            style={[styles.input, errors.phoneNumber ? styles.inputError : null]}
            placeholder="Phone Number"
            placeholderTextColor="#71717a"
            value={formData.phoneNumber}
            onChangeText={handlePhoneChange}
            keyboardType="phone-pad"
            autoComplete="tel"
            editable={!isLoading}
            />
            {errors.phoneNumber ? <Text style={styles.errorText}>{errors.phoneNumber}</Text> : null}
          </View>

          <View>
            <Pressable
              style={[styles.input, styles.dateInput, errors.birthDate ? styles.inputError : null]}
              onPress={() => setIsDatePickerVisible(true)}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Select birth date"
            >
              <Text style={[styles.dateText, !formData.birthDate ? styles.datePlaceholder : null]}>
                {formData.birthDate || 'Birth Date'}
              </Text>
            </Pressable>
            {isDatePickerVisible ? (
              <DateTimePicker
                value={formData.birthDate ? new Date(formData.birthDate) : new Date()}
                mode="date"
                maximumDate={maximumBirthDate}
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
              />
            ) : null}
            {errors.birthDate ? <Text style={styles.errorText}>{errors.birthDate}</Text> : null}
          </View>

          <View>
            <TextInput
            style={[styles.input, errors.password ? styles.inputError : null]}
            placeholder="Password"
            placeholderTextColor="#71717a"
            value={formData.password}
            onChangeText={handlePasswordChange}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password-new"
            editable={!isLoading}
            />
            {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
          </View>

          <View>
            <TextInput
            style={[styles.input, errors.confirmPassword ? styles.inputError : null]}
            placeholder="Confirm Password"
            placeholderTextColor="#71717a"
            value={formData.confirmPassword}
            onChangeText={handleConfirmPasswordChange}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="password-new"
            editable={!isLoading}
            />
            {errors.confirmPassword ? (
              <Text style={styles.errorText}>{errors.confirmPassword}</Text>
            ) : null}
          </View>

          <Pressable 
            style={[styles.signUpButton, isLoading && styles.signUpButtonDisabled]} 
            onPress={handleSignUp}
            disabled={isLoading}
          >
            <Text style={styles.signUpButtonText}>
              {isLoading ? 'Signing up...' : 'Sign Up'}
            </Text>
          </Pressable>

          <View style={styles.loginPrompt}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={styles.loginLink}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    zIndex: 1,
    padding: 8,
  },
  backIcon: {
    color: '#ffffff',
    fontSize: 20,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  input: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#ffffff',
  },
  inputError: {
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  dateInput: {
    justifyContent: 'center',
  },
  dateText: {
    color: '#ffffff',
    fontSize: 16,
  },
  datePlaceholder: {
    color: '#71717a',
  },
  signUpButton: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  signUpButtonText: {
    color: '#18181b',
    fontSize: 16,
    fontWeight: '600',
  },
  signUpButtonDisabled: {
    opacity: 0.7,
  },
  loginPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  loginText: {
    color: '#71717a',
    fontSize: 14,
  },
  loginLink: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
}); 