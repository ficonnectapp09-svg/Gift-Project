import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  FormError,
  FormInput,
  KeyboardAwareScreen,
  OTPInput,
  PasswordInput,
  PhoneInput,
  PincodeInput,
  PrimaryButton,
} from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { validateIndianPhone, validateNewPassword, validatePincode, validateRequiredName } from '../utils/validation';

export function PersonalInfoScreen({ navigation }) {
  const { updateUser } = useAuth();
  const { theme } = useTheme();
  const [form, setForm] = useState({ name: '', email: '', phone: '', alternatePhone: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    userApi.getProfile().then((p) => {
      if (p) setForm({ name: p.name || '', email: p.email || '', phone: p.phone || '', alternatePhone: p.alternatePhone || '' });
    }).catch(() => {});
  }, []);

  const onSave = async () => {
    const nameErr = validateRequiredName(form.name, 'Full Name');
    const altErr = validateIndianPhone(form.alternatePhone, false);
    if (nameErr || altErr) {
      setErr(nameErr || altErr);
      return;
    }
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      const updated = await userApi.updateProfile({ name: form.name.trim(), alternatePhone: form.alternatePhone });
      updateUser({ name: updated?.name });
      setMsg('Personal information updated & synced!');
    } catch (e) {
      setErr(e?.response?.data?.message || 'Unable to update profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScreen title="Personal Information" headerVariant="light" onBack={() => navigation.goBack()}>
      <FormError message={err} />
      {!!msg && <Text style={[styles.banner, { backgroundColor: theme.colors.successBg, color: theme.colors.success }]}>{msg}</Text>}
      <FormInput label="Full Name *" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="Full Name" />
      <FormInput label="Email Address" value={form.email} editable={false} />
      <FormInput label="Verified Mobile Number" value={form.phone} editable={false} />
      <PhoneInput label="Alternate Mobile Number" value={form.alternatePhone} onChangeText={(alternatePhone) => setForm({ ...form, alternatePhone })} placeholder="10-digit Mobile" />
      <PrimaryButton title="Save Changes" onPress={onSave} loading={busy} />
    </KeyboardAwareScreen>
  );
}

export function FamilyDetailsScreen({ navigation }) {
  const { updateUser } = useAuth();
  const { theme } = useTheme();
  const [familyName, setFamilyName] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    userApi.getProfile().then((p) => p && setFamilyName(p.familyName || '')).catch(() => {});
  }, []);

  const onSave = async () => {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      const updated = await userApi.updateProfile({ familyName: familyName.trim() });
      updateUser({ familyName: updated?.familyName });
      setMsg('Family details saved!');
    } catch (e) {
      setErr(e?.response?.data?.message || 'Unable to save family details');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScreen title="Family Details" headerVariant="light" onBack={() => navigation.goBack()}>
      <FormError message={err} />
      {!!msg && <Text style={[styles.banner, { backgroundColor: theme.colors.successBg, color: theme.colors.success }]}>{msg}</Text>}
      <FormInput label="Family / House Name" value={familyName} onChangeText={setFamilyName} placeholder="Enter your family name" />
      <PrimaryButton title="Save Family Details" onPress={onSave} loading={busy} />
    </KeyboardAwareScreen>
  );
}

export function AddressDetailsScreen({ navigation }) {
  const { theme } = useTheme();
  const [addr, setAddr] = useState({
    doorNumber: '', street: '', area: '', village: '', city: '', district: '', state: '', pincode: '', country: 'India',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    userApi.getProfile().then((p) => {
      if (p?.address) setAddr((prev) => ({ ...prev, ...p.address }));
    }).catch(() => {});
  }, []);

  const onSave = async () => {
    const pinErr = validatePincode(addr.pincode, false);
    if (pinErr) {
      setErr(pinErr);
      return;
    }
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      await userApi.updateProfile({ address: addr });
      setMsg('Address saved & synchronized!');
    } catch (e) {
      setErr(e?.response?.data?.message || 'Unable to save address');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScreen title="Address Details" headerVariant="light" onBack={() => navigation.goBack()}>
      <FormError message={err} />
      {!!msg && <Text style={[styles.banner, { backgroundColor: theme.colors.successBg, color: theme.colors.success }]}>{msg}</Text>}
      {[
        ['doorNumber', 'Door Number'],
        ['street', 'Street'],
        ['area', 'Area'],
        ['village', 'Village'],
        ['city', 'Town / City'],
        ['district', 'District'],
        ['state', 'State'],
      ].map(([k, label]) => (
        <FormInput key={k} label={label} value={addr[k]} onChangeText={(v) => setAddr({ ...addr, [k]: v })} placeholder={label} />
      ))}
      <PincodeInput label="Pincode" value={addr.pincode} onChangeText={(v) => setAddr({ ...addr, pincode: v })} placeholder="6-digit PIN code" />
      <FormInput label="Country" value={addr.country} onChangeText={(v) => setAddr({ ...addr, country: v })} placeholder="Country" />
      <PrimaryButton title="Save Address" onPress={onSave} loading={busy} />
    </KeyboardAwareScreen>
  );
}

export function AccountSecurityScreen({ navigation }) {
  const { updateUser } = useAuth();
  const { theme } = useTheme();
  const [phoneFlow, setPhoneFlow] = useState({ currentPassword: '', newPhone: '', otp: '', step: 'request', msg: '', err: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '', msg: '', err: '' });

  return (
    <KeyboardAwareScreen title="Account Security" headerVariant="light" onBack={() => navigation.goBack()}>
      <Text style={[styles.section, { color: theme.colors.text }]}>Verified Mobile Number Change</Text>
      <FormError message={phoneFlow.err} />
      {!!phoneFlow.msg && <Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: '600' }}>{phoneFlow.msg}</Text>}
      {phoneFlow.step === 'request' ? (
        <>
          <PasswordInput label="Current Password" value={phoneFlow.currentPassword} onChangeText={(v) => setPhoneFlow({ ...phoneFlow, currentPassword: v })} />
          <PhoneInput label="New Mobile Number" value={phoneFlow.newPhone} onChangeText={(v) => setPhoneFlow({ ...phoneFlow, newPhone: v })} placeholder="10-digit Mobile" />
          <PrimaryButton
            title="Send Verification OTP"
            onPress={async () => {
              const pErr = validateIndianPhone(phoneFlow.newPhone, true);
              if (!phoneFlow.currentPassword || pErr) {
                setPhoneFlow({ ...phoneFlow, err: pErr || 'Current password is required.' });
                return;
              }
              try {
                const res = await userApi.requestPhoneChange({ currentPassword: phoneFlow.currentPassword, newPhone: phoneFlow.newPhone });
                setPhoneFlow({ ...phoneFlow, step: 'verify', err: '', msg: res?.devOtp ? `OTP (dev): ${res.devOtp}` : 'OTP sent.' });
              } catch (e) {
                setPhoneFlow({ ...phoneFlow, err: e?.response?.data?.message || 'Request failed' });
              }
            }}
          />
        </>
      ) : (
        <>
          <OTPInput label="6-digit OTP" value={phoneFlow.otp} onChangeText={(v) => setPhoneFlow({ ...phoneFlow, otp: v })} placeholder="Enter 6-digit OTP" />
          <PrimaryButton
            title="Verify & Update Mobile"
            onPress={async () => {
              try {
                const res = await userApi.verifyPhoneChange(phoneFlow.otp);
                updateUser({ phone: res.phone });
                setPhoneFlow({ currentPassword: '', newPhone: '', otp: '', step: 'request', err: '', msg: 'Mobile verified & updated!' });
              } catch (e) {
                setPhoneFlow({ ...phoneFlow, err: e?.response?.data?.message || 'Invalid OTP' });
              }
            }}
          />
        </>
      )}

      <Text style={[styles.section, { color: theme.colors.text, marginTop: 12 }]}>Change Password</Text>
      <FormError message={pwForm.err} />
      {!!pwForm.msg && <Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: '600' }}>{pwForm.msg}</Text>}
      <PasswordInput label="Current Password" value={pwForm.currentPassword} onChangeText={(v) => setPwForm({ ...pwForm, currentPassword: v })} />
      <PasswordInput label="New Password" value={pwForm.newPassword} onChangeText={(v) => setPwForm({ ...pwForm, newPassword: v })} showStrength />
      <PasswordInput label="Confirm New Password" value={pwForm.confirmPassword} onChangeText={(v) => setPwForm({ ...pwForm, confirmPassword: v })} />
      <PrimaryButton
        title="Update Password"
        onPress={async () => {
          const pwdErr = validateNewPassword(pwForm.newPassword);
          if (!pwForm.currentPassword) {
            setPwForm({ ...pwForm, err: 'Current password is required.' });
            return;
          }
          if (pwdErr) {
            setPwForm({ ...pwForm, err: pwdErr });
            return;
          }
          if (pwForm.confirmPassword !== pwForm.newPassword) {
            setPwForm({ ...pwForm, err: 'Passwords do not match.' });
            return;
          }
          try {
            await userApi.changePassword(pwForm.currentPassword, pwForm.newPassword);
            setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '', err: '', msg: 'Password updated! Your history remains intact.' });
          } catch (e) {
            setPwForm({ ...pwForm, err: e?.response?.data?.message || 'Update failed' });
          }
        }}
      />
    </KeyboardAwareScreen>
  );
}

export function HelpPrivacyScreen({ navigation }) {
  const { theme } = useTheme();
  return (
    <KeyboardAwareScreen title="Help & Privacy" headerVariant="light" onBack={() => navigation.goBack()}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.text, fontWeight: '700', fontSize: 15 }}>Permanent Gift History</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, lineHeight: 20 }}>
          All your contributions, invitations, and gift relationships are securely retained on the centralized Gift Project backend under your permanent User ID. Reinstalling the app or switching devices restores your full authorized history automatically upon login.
        </Text>
      </View>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  section: { fontSize: 15, fontWeight: '800' },
  banner: { padding: 12, borderRadius: 12, fontSize: 12, fontWeight: '600' },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
});
