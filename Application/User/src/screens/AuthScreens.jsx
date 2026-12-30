import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { TYPOGRAPHY } from '../theme/theme';
import {
  EmailInput,
  FormError,
  FormInput,
  KeyboardAwareScreen,
  OTPInput,
  PasswordInput,
  PhoneInput,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui';
import {
  normalizeEmail,
  validateEmail,
  validateIndianPhone,
  validateNewPassword,
  validateRequiredName,
} from '../utils/validation';

export function LoginScreen({ navigation }) {
  const { login, demoLogin, pendingRoute, setPendingRoute } = useAuth();
  const { theme, t } = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const navigateAfterAuth = () => {
    if (pendingRoute) {
      const target = pendingRoute;
      setPendingRoute(null);
      navigation.replace(target.name, target.params);
    } else {
      navigation.popToTop();
    }
  };

  const onLogin = async () => {
    if (!identifier.trim() || !password) {
      setError('Please enter your email or mobile number and password.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await login(identifier.trim(), password);
      navigateAfterAuth();
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid credentials');
    } finally {
      setBusy(false);
    }
  };

  const onDemoLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await demoLogin();
      navigateAfterAuth();
    } catch (err) {
      setError(err?.response?.data?.message || 'Demo login unavailable');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScreen title="Sign In" headerVariant="light" onBack={() => navigation.goBack()} contentContainerStyle={styles.container}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.brandHeader}>
          <Image source={require('../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[styles.title, { color: theme.colors.text, fontFamily: TYPOGRAPHY.serif }]}>Gift Project</Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>Sign in to your permanent account</Text>
        </View>

        <FormError message={error} />

        <FormInput
          label="Email or Mobile Number"
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="you@example.com or 9876543210"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <PasswordInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Enter password"
        />

        <PrimaryButton title={t('login')} onPress={onLogin} loading={busy} />
        <SecondaryButton title={t('demoLogin')} onPress={onDemoLogin} disabled={busy} />

        <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
          <Text style={[styles.link, { color: theme.colors.primary }]}>Forgot Password / Recover Account?</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={[styles.link, { color: theme.colors.primary }]}>New user? Create Account</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScreen>
  );
}

export function RegisterScreen({ navigation }) {
  const { register, demoLogin, pendingRoute, setPendingRoute } = useAuth();
  const { theme, t } = useTheme();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const navigateAfterAuth = () => {
    if (pendingRoute) {
      const target = pendingRoute;
      setPendingRoute(null);
      navigation.replace(target.name, target.params);
    } else {
      navigation.popToTop();
    }
  };

  const onRegister = async () => {
    const errs = {
      name: validateRequiredName(form.name, 'Full name'),
      email: validateEmail(form.email, true),
      phone: validateIndianPhone(form.phone, false),
      password: validateNewPassword(form.password),
      confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match.' : '',
    };
    setFieldErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    setError('');
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        email: normalizeEmail(form.email),
        phone: form.phone || undefined,
        password: form.password,
      });
      navigateAfterAuth();
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScreen title="Create Account" headerVariant="light" onBack={() => navigation.goBack()} contentContainerStyle={styles.container}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.brandHeader}>
          <Image source={require('../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[styles.title, { color: theme.colors.text, fontFamily: TYPOGRAPHY.serif }]}>Create Account</Text>
        </View>
        <FormError message={error} />
        <FormInput
          label="Full Name *"
          value={form.name}
          onChangeText={(name) => setForm({ ...form, name })}
          placeholder="Your full name"
          error={fieldErrors.name}
        />
        <EmailInput
          label="Email Address *"
          value={form.email}
          onChangeText={(email) => setForm({ ...form, email })}
          placeholder="you@example.com"
          error={fieldErrors.email}
        />
        <PhoneInput
          label="Mobile Number"
          value={form.phone}
          onChangeText={(phone) => setForm({ ...form, phone })}
          placeholder="10-digit mobile number"
          error={fieldErrors.phone}
        />
        <PasswordInput
          label="Password *"
          value={form.password}
          onChangeText={(password) => setForm({ ...form, password })}
          placeholder="Min 8 chars (A-Z, a-z, 0-9)"
          showStrength
          error={fieldErrors.password}
        />
        <PasswordInput
          label="Confirm Password *"
          value={form.confirmPassword}
          onChangeText={(confirmPassword) => setForm({ ...form, confirmPassword })}
          placeholder="Re-enter password"
          error={fieldErrors.confirmPassword}
        />
        <PrimaryButton title={t('register')} onPress={onRegister} loading={busy} />
        <SecondaryButton
          title={t('demoLogin')}
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await demoLogin();
              navigateAfterAuth();
            } catch (err) {
              setError(err?.response?.data?.message || 'Demo login unavailable');
            } finally {
              setBusy(false);
            }
          }}
        />
      </View>
    </KeyboardAwareScreen>
  );
}

export function ForgotPasswordScreen({ navigation }) {
  const { theme } = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState('request');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onRequest = async () => {
    if (!identifier.trim()) {
      setError('Enter your registered email or mobile number.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { userApi } = require('../services/userApi');
      const res = await userApi.forgotPassword(identifier.trim());
      setStep('reset');
      setMsg(res?.devOtp ? `Recovery code (dev): ${res.devOtp}` : 'Recovery code sent.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to request recovery code');
    } finally {
      setBusy(false);
    }
  };

  const onReset = async () => {
    if (otp.length < 4) {
      setError('Enter the verification code.');
      return;
    }
    const pwdErr = validateNewPassword(newPassword);
    if (pwdErr) {
      setError(pwdErr);
      return;
    }
    if (confirmPassword !== newPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { userApi } = require('../services/userApi');
      await userApi.resetPassword({ identifier: identifier.trim(), otp, newPassword });
      navigation.replace('Login');
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid or expired recovery code');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScreen title="Account Recovery" headerVariant="light" onBack={() => navigation.goBack()} contentContainerStyle={styles.container}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text, fontFamily: TYPOGRAPHY.serif }]}>Account Recovery</Text>
        <FormError message={error} />
        {!!msg && (
          <View style={{ backgroundColor: theme.colors.successBg, padding: 12, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.success, fontSize: 12 }}>{msg}</Text>
          </View>
        )}
        {step === 'request' ? (
          <>
            <FormInput
              label="Registered Email or Mobile"
              value={identifier}
              onChangeText={setIdentifier}
              placeholder="you@example.com or 9876543210"
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <PrimaryButton title="Send Recovery Code" onPress={onRequest} loading={busy} />
          </>
        ) : (
          <>
            <OTPInput label="6-digit Recovery Code" value={otp} onChangeText={setOtp} placeholder="Enter OTP" />
            <PasswordInput
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Min 8 chars (A-Z, a-z, 0-9)"
              showStrength
            />
            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
            />
            <PrimaryButton title="Reset Password" onPress={onReset} loading={busy} />
          </>
        )}
      </View>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 18, justifyContent: 'center' },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 14 },
  brandHeader: { alignItems: 'center', gap: 6, marginBottom: 4 },
  logo: { width: 58, height: 58 },
  title: { fontSize: 24, fontWeight: '800' },
  link: { textAlign: 'center', fontWeight: '700', fontSize: 13, marginTop: 2 },
});
