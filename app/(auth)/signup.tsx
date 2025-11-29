import React, { useState, useCallback } from 'react';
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
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAuth } from '../../contexts/AuthContext';
import { authStyles } from '../../styles/auth';

// Form data interface
interface SignUpFormData {
  name: string;
  email: string;
  phoneNumber: string;
  birthDate: string;
  password: string;
  confirmPassword: string;
}

// Step component interfaces
interface StepProps {
  formData: SignUpFormData;
  onUpdate: (updates: Partial<SignUpFormData>) => void;
  onNext: () => void;
  onBack: () => void;
  errors: Record<string, string>;
  isLoading: boolean;
}

// Helper function to format date
const formatDateISO = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Validation functions
const validateName = (name: string): string => {
  if (!name.trim()) return 'Name is required';
  if (name.length < 2) return 'Name must be at least 2 characters';
  if (name.length > 50) return 'Name must be less than 50 characters';
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ\s'\-]+$/.test(name.trim())) {
    return 'Name can only contain letters, spaces, apostrophes, and hyphens';
  }
  return '';
};

const validateEmail = (email: string): string => {
  if (!email) return 'Email is required';
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) return 'Please enter a valid email address';
  return '';
};

const validatePhone = (phone: string): string => {
  if (!phone.trim()) return 'Phone number is required';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return 'Phone number must be at least 10 digits';
  if (digits.length > 15) return 'Phone number must be less than 15 digits';
  if (!/^\d+$/.test(digits)) return 'Phone number can only contain digits';
  return '';
};

const validatePassword = (password: string): string => {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 16) return 'Password must be no more than 16 characters';
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>\/?])/.test(password)) {
    return 'Password must include uppercase, lowercase, number, and special character';
  }
  return '';
};

const validateConfirmPassword = (password: string, confirmPassword: string): string => {
  if (!confirmPassword) return 'Please confirm your password';
  if (password !== confirmPassword) return "Passwords don't match";
  return '';
};

const validateBirthDate = (birthDate: string): string => {
  if (!birthDate) return 'Birth date is required';
  const birthDateObj = new Date(birthDate);
  const today = new Date();
  const age = today.getFullYear() - birthDateObj.getFullYear();
  const monthDiff = today.getMonth() - birthDateObj.getMonth();
  if (age < 13 || (age === 13 && monthDiff < 0) || (age === 13 && monthDiff === 0 && today.getDate() < birthDateObj.getDate())) {
    return 'You must be at least 13 years old';
  }
  return '';
};

// Step 1: Personal Information
function PersonalInfoStep({ formData, onUpdate, onNext, errors, isLoading }: StepProps) {
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const validateAndNext = useCallback(() => {
    const nameError = validateName(formData.name);
    const emailError = validateEmail(formData.email);
    const phoneError = validatePhone(formData.phoneNumber);

    const newErrors = {
      name: nameError,
      email: emailError,
      phoneNumber: phoneError,
    };

    setLocalErrors(newErrors);

    if (!nameError && !emailError && !phoneError) {
      onNext();
    }
  }, [formData, onNext]);

  const allErrors = { ...errors, ...localErrors };

  return (
    <View style={authStyles.stepContainer}>
      <Text style={authStyles.stepTitle}>Personal Information</Text>
      <Text style={authStyles.stepSubtitle}>Tell us about yourself</Text>

      <View style={authStyles.inputGroup}>
        <Text style={authStyles.inputLabel}>Full Name</Text>
        <TextInput
          style={[authStyles.input, allErrors.name && authStyles.inputError]}
          placeholder="Enter your full name"
          placeholderTextColor="#71717a"
          value={formData.name}
          onChangeText={(text) => onUpdate({ name: text })}
          autoCapitalize="words"
          autoComplete="name"
          editable={!isLoading}
        />
        {allErrors.name && <Text style={authStyles.errorText}>{allErrors.name}</Text>}
      </View>

      <View style={authStyles.inputGroup}>
        <Text style={authStyles.inputLabel}>Email Address</Text>
        <TextInput
          style={[authStyles.input, allErrors.email && authStyles.inputError]}
          placeholder="Enter your email"
          placeholderTextColor="#71717a"
          value={formData.email}
          onChangeText={(text) => onUpdate({ email: text })}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          editable={!isLoading}
        />
        {allErrors.email && <Text style={authStyles.errorText}>{allErrors.email}</Text>}
      </View>

      <View style={authStyles.inputGroup}>
        <Text style={authStyles.inputLabel}>Phone Number</Text>
        <TextInput
          style={[authStyles.input, allErrors.phoneNumber && authStyles.inputError]}
          placeholder="Enter your phone number"
          placeholderTextColor="#71717a"
          value={formData.phoneNumber}
          onChangeText={(text) => onUpdate({ phoneNumber: text.replace(/\D/g, '') })}
          keyboardType="phone-pad"
          autoComplete="tel"
          editable={!isLoading}
        />
        {allErrors.phoneNumber && <Text style={authStyles.errorText}>{allErrors.phoneNumber}</Text>}
      </View>

      <TouchableOpacity
        style={[authStyles.nextButton, isLoading && authStyles.buttonDisabled]}
        onPress={validateAndNext}
        disabled={isLoading}
      >
        <Text style={authStyles.nextButtonText}>Next</Text>
      </TouchableOpacity>
    </View>
  );
}

// Step 2: Account Security
function AccountSecurityStep({ formData, onUpdate, onNext, onBack, errors, isLoading }: StepProps) {
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);

  const validateAndNext = useCallback(() => {
    const passwordError = validatePassword(formData.password);
    const confirmPasswordError = validateConfirmPassword(formData.password, formData.confirmPassword);

    const newErrors = {
      password: passwordError,
      confirmPassword: confirmPasswordError,
    };

    setLocalErrors(newErrors);

    if (!passwordError && !confirmPasswordError) {
      onNext();
    }
  }, [formData, onNext]);

  const allErrors = { ...errors, ...localErrors };

  return (
    <View style={authStyles.stepContainer}>
      <Text style={authStyles.stepTitle}>Account Security</Text>
      <Text style={authStyles.stepSubtitle}>Create a strong password</Text>

      <View style={authStyles.inputGroup}>
        <Text style={authStyles.inputLabel}>Password</Text>
        <View style={authStyles.inputWrapper}>
          <TextInput
            style={[authStyles.input, authStyles.inputWithToggle, allErrors.password && authStyles.inputError]}
            placeholder="Create a password"
            placeholderTextColor="#71717a"
            value={formData.password}
            onChangeText={(text) => onUpdate({ password: text })}
            secureTextEntry={!isPasswordVisible}
            autoCapitalize="none"
            autoComplete="password-new"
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
        {allErrors.password && <Text style={authStyles.errorText}>{allErrors.password}</Text>}
        
        <View style={authStyles.passwordRequirements}>
          <Text style={authStyles.requirementTitle}>Password requirements:</Text>
          <Text style={[authStyles.requirement, formData.password.length >= 8 && authStyles.requirementMet]}>
            • At least 8 characters
          </Text>
          <Text style={[authStyles.requirement, /[A-Z]/.test(formData.password) && authStyles.requirementMet]}>
            • One uppercase letter
          </Text>
          <Text style={[authStyles.requirement, /[a-z]/.test(formData.password) && authStyles.requirementMet]}>
            • One lowercase letter
          </Text>
          <Text style={[authStyles.requirement, /\d/.test(formData.password) && authStyles.requirementMet]}>
            • One number
          </Text>
          <Text style={[authStyles.requirement, /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>\/?]/.test(formData.password) && authStyles.requirementMet]}>
            • One special character
          </Text>
        </View>
      </View>

      <View style={authStyles.inputGroup}>
        <Text style={authStyles.inputLabel}>Confirm Password</Text>
        <View style={authStyles.inputWrapper}>
          <TextInput
            style={[authStyles.input, authStyles.inputWithToggle, allErrors.confirmPassword && authStyles.inputError]}
            placeholder="Confirm your password"
            placeholderTextColor="#71717a"
            value={formData.confirmPassword}
            onChangeText={(text) => onUpdate({ confirmPassword: text })}
            secureTextEntry={!isConfirmVisible}
            autoCapitalize="none"
            autoComplete="password-new"
            editable={!isLoading}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isConfirmVisible ? 'Hide password' : 'Show password'}
            onPress={() => setIsConfirmVisible((v) => !v)}
            style={authStyles.inputToggle}
          >
            <FontAwesome5
              name={isConfirmVisible ? 'eye-slash' : 'eye'}
              size={18}
              color="#9ca3af"
            />
          </TouchableOpacity>
        </View>
        {allErrors.confirmPassword && <Text style={authStyles.errorText}>{allErrors.confirmPassword}</Text>}
      </View>

      <View style={authStyles.buttonGroup}>
        <TouchableOpacity
          style={[authStyles.stepBackButton, isLoading && authStyles.buttonDisabled]}
          onPress={onBack}
          disabled={isLoading}
        >
          <Text style={authStyles.backButtonText}>Back</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[authStyles.nextButton, isLoading && authStyles.buttonDisabled]}
          onPress={validateAndNext}
          disabled={isLoading}
        >
          <Text style={authStyles.nextButtonText}>Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Step 3: Birth Date
function BirthDateStep({ formData, onUpdate, onBack, errors, isLoading }: StepProps) {
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [isDatePickerVisible, setIsDatePickerVisible] = useState(false);
  const { signUp } = useAuth();

  const handleDateChange = useCallback((event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setIsDatePickerVisible(false);
    }
    
    if (event.type === 'dismissed') {
      setIsDatePickerVisible(false);
      return;
    }
    
    if (selectedDate) {
      const formattedDate = formatDateISO(selectedDate);
      onUpdate({ birthDate: formattedDate });
      // Clear error when user selects a date
      setLocalErrors(prev => ({ ...prev, birthDate: '' }));
    }
  }, [onUpdate]);

  const validateAndSubmit = useCallback(async () => {
    const birthDateError = validateBirthDate(formData.birthDate);

    if (birthDateError) {
      setLocalErrors({ birthDate: birthDateError });
      return;
    }

    setLocalErrors({});

    try {
      await signUp(
        formData.email,
        formData.password,
        formData.name,
        formData.birthDate,
        formData.phoneNumber
      );
      console.log('✅ Signup successful, waiting for navigation...');
      // Navigation is handled by RootLayoutNav useEffect
    } catch (error) {
      console.error('❌ Signup error:', error);
      Alert.alert('Sign-up Failed', (error as Error).message || 'An unexpected error occurred. Please try again.');
    }
  }, [formData, signUp]);

  const allErrors = { ...errors, ...localErrors };

  return (
    <View style={authStyles.stepContainer}>
      <Text style={authStyles.stepTitle}>Birth Date</Text>
      <Text style={authStyles.stepSubtitle}>We need this for age verification</Text>

      <View style={authStyles.inputGroup}>
        <Text style={authStyles.inputLabel}>Date of Birth</Text>
        <TouchableOpacity
          style={[authStyles.dateInput, allErrors.birthDate && authStyles.inputError]}
          onPress={() => setIsDatePickerVisible(true)}
          disabled={isLoading}
        >
          <Text style={[authStyles.dateText, !formData.birthDate && authStyles.placeholderText]}>
            {formData.birthDate ? new Date(formData.birthDate).toLocaleDateString() : 'Select your birth date'}
          </Text>
        </TouchableOpacity>
        {allErrors.birthDate && <Text style={authStyles.errorText}>{allErrors.birthDate}</Text>}
        
        {isDatePickerVisible && (
          <DateTimePicker
            value={formData.birthDate ? new Date(formData.birthDate) : new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={new Date()}
            onChange={handleDateChange}
          />
        )}
      </View>

      <View style={authStyles.buttonGroup}>
        <TouchableOpacity
          style={[authStyles.stepBackButton, isLoading && authStyles.buttonDisabled]}
          onPress={onBack}
          disabled={isLoading}
        >
          <Text style={authStyles.backButtonText}>Back</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[authStyles.submitButton, isLoading && authStyles.buttonDisabled]}
          onPress={validateAndSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={authStyles.submitButtonText}>Create Account</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Main SignUp Component
export default function SignUp() {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<SignUpFormData>({
    name: '',
    email: '',
    phoneNumber: '',
    birthDate: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleUpdate = useCallback((updates: Partial<SignUpFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
    // Clear errors for updated fields
    const newErrors = { ...errors };
    Object.keys(updates).forEach(key => {
      delete newErrors[key];
    });
    setErrors(newErrors);
  }, [errors]);

  const handleNext = useCallback(() => {
    setCurrentStep(prev => Math.min(prev + 1, 3));
  }, []);

  const handleBack = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  }, []);

  const renderStep = () => {
    const stepProps = {
      formData,
      onUpdate: handleUpdate,
      onNext: handleNext,
      onBack: handleBack,
      errors,
      isLoading,
    };

    switch (currentStep) {
      case 1:
        return <PersonalInfoStep {...stepProps} />;
      case 2:
        return <AccountSecurityStep {...stepProps} />;
      case 3:
        return <BirthDateStep {...stepProps} />;
      default:
        return <PersonalInfoStep {...stepProps} />;
    }
  };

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
          <Text style={authStyles.title}>Create Account</Text>
        </View>

        <View style={authStyles.progressContainer}>
          <View style={authStyles.progressBar}>
            <View style={[authStyles.progressFill, { width: `${(currentStep / 3) * 100}%` }]} />
          </View>
          <Text style={authStyles.progressText}>Step {currentStep} of 3</Text>
        </View>

        <ScrollView 
          style={authStyles.scrollView}
          contentContainerStyle={authStyles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderStep()}
        </ScrollView>

        <View style={authStyles.footer}>
          <Text style={authStyles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={authStyles.footerLink}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

 