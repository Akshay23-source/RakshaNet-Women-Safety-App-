import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch, Alert } from 'react-native';
import {
  User,
  Phone,
  Watch,
  Smartphone,
  Shield,
  Layers,
  Trash2,
  Plus,
  Heart,
  Save,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
  HeartHandshake,
} from 'lucide-react-native';
import { Colors, Spacing, Radius } from '../theme';
import { useSafety } from '../context/SafetyContext';

interface ProfileScreenProps {
  onOpenPublicServiceHub?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ onOpenPublicServiceHub }) => {
  const {
    userProfile,
    updateUserProfile,
    contacts,
    addContact,
    deleteContact,
    appMode,
    setAppMode,
    isShakeEnabled,
    setShakeEnabled,
    callEmergencyNumber,
  } = useSafety();

  // Profile Form state
  const [name, setName] = useState(userProfile.fullName);
  const [phone, setPhone] = useState(userProfile.phone);
  const [bloodGroup, setBloodGroup] = useState(userProfile.bloodGroup);
  const [emergencyNote, setEmergencyNote] = useState(userProfile.emergencyNote || '');
  const [isSaved, setIsSaved] = useState(false);

  // New Contact state
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactRel, setNewContactRel] = useState('Guardian');

  // Smartwatch simulation state
  const [isWatchConnected, setIsWatchConnected] = useState(true);

  const handleSaveProfile = async () => {
    await updateUserProfile({
      fullName: name,
      phone,
      bloodGroup,
      emergencyNote,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleCreateContact = async () => {
    if (!newContactName.trim() || !newContactPhone.trim()) {
      Alert.alert('Details Required', 'Please enter both name and mobile number.');
      return;
    }

    await addContact({
      name: newContactName,
      phone: newContactPhone,
      relationship: newContactRel,
      priority: contacts.length + 1,
      isPrimary: contacts.length === 0,
    });

    setNewContactName('');
    setNewContactPhone('');
    setShowAddContact(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      {/* 1. Profile Header Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <User size={30} color={Colors.textLight} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{userProfile.fullName}</Text>
          <Text style={styles.profilePhone}>{userProfile.phone}</Text>
          <View style={styles.bloodBadge}>
            <Heart size={12} color={Colors.emergencyRed} />
            <Text style={styles.bloodBadgeText}>Blood Group: {userProfile.bloodGroup}</Text>
          </View>
        </View>
      </View>

      {/* Public Service & Government Readiness Card */}
      <View style={styles.publicServiceCard}>
        <View style={styles.publicServiceTop}>
          <View style={styles.publicServiceIconBadge}>
            <ShieldCheck size={22} color={Colors.safeGreen} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <Text style={styles.publicServiceTitle}>Public Service Edition</Text>
              <View style={styles.freeBadge}>
                <Text style={styles.freeBadgeText}>100% FREE PUBLIC SAFETY</Text>
              </View>
            </View>
            <Text style={styles.publicServiceDesc}>
              Zero subscriptions, zero advertisements & zero data tracking. All safety features, unlimited contacts, and 90-day evidence vault are freely accessible for all citizens.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.publicServiceActionBtn}
          onPress={() => onOpenPublicServiceHub?.()}
          activeOpacity={0.85}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <HeartHandshake size={15} color={Colors.safeGreen} />
            <Text style={styles.publicServiceActionBtnText}>
              Citizen Charter & Gov Readiness Hub
            </Text>
          </View>
          <ChevronRight size={16} color={Colors.safeGreen} />
        </TouchableOpacity>
      </View>

      {/* 2. Platform Mode Selection (Production vs Demo) */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Layers size={18} color={appMode === 'production' ? Colors.safeGreen : Colors.warningAmber} />
          <Text style={styles.cardHeaderTitle}>Operational App Mode</Text>
        </View>
        <Text style={styles.sectionDesc}>
          {appMode === 'production'
            ? 'Production Mode: Dispatches genuine SMS alerts and initiates real emergency calls to contacts and helplines.'
            : 'Demo Mode: Simulates multi-hop mesh relays, helper responses, and network escalation for testing.'}
        </Text>

        <View style={styles.modeToggleRow}>
          <TouchableOpacity
            style={[styles.modeButton, appMode === 'production' && styles.modeButtonActiveProd]}
            onPress={() => setAppMode('production')}
          >
            <Text style={[styles.modeButtonText, appMode === 'production' && styles.modeButtonTextActive]}>
              🛡️ Production Mode
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeButton, appMode === 'demo' && styles.modeButtonActiveDemo]}
            onPress={() => setAppMode('demo')}
          >
            <Text style={[styles.modeButtonText, appMode === 'demo' && styles.modeButtonTextActive]}>
              🧪 Demo Mode
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 3. Trusted Emergency Contacts Manager */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Phone size={18} color={Colors.primary} />
          <Text style={styles.cardHeaderTitle}>Trusted Contacts ({contacts.length})</Text>
          <TouchableOpacity style={styles.addContactBtn} onPress={() => setShowAddContact(!showAddContact)}>
            <Plus size={16} color={Colors.textLight} />
            <Text style={styles.addContactBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        {/* Add Contact Input Drawer */}
        {showAddContact && (
          <View style={styles.addContactForm}>
            <Text style={styles.fieldLabel}>Contact Name</Text>
            <TextInput
              style={styles.textInput}
              value={newContactName}
              onChangeText={setNewContactName}
              placeholder="e.g. Sister, Mom, Friend"
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.fieldLabel}>Phone Number</Text>
            <TextInput
              style={styles.textInput}
              value={newContactPhone}
              onChangeText={setNewContactPhone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              placeholderTextColor={Colors.textMuted}
            />

            <View style={styles.addActionsRow}>
              <TouchableOpacity style={styles.saveContactBtn} onPress={handleCreateContact}>
                <Text style={styles.saveContactBtnText}>Save Contact</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cancelContactBtn}
                onPress={() => setShowAddContact(false)}
              >
                <Text style={styles.cancelContactBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Contact List */}
        {contacts.map((contact) => (
          <View key={contact.id} style={styles.contactItem}>
            <View style={{ flex: 1 }}>
              <View style={styles.contactTitleRow}>
                <Text style={styles.contactName}>{contact.name}</Text>
                {contact.isPrimary && <Text style={styles.primaryBadge}>Primary</Text>}
              </View>
              <Text style={styles.contactNumber}>{contact.phone} • {contact.relationship}</Text>
            </View>

            <View style={styles.contactActions}>
              <TouchableOpacity
                style={styles.contactCallBtn}
                onPress={() => callEmergencyNumber(contact.phone)}
              >
                <Phone size={14} color={Colors.safeGreen} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.contactDeleteBtn}
                onPress={() => deleteContact(contact.id)}
              >
                <Trash2 size={14} color={Colors.emergencyRed} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      {/* 4. Sensor & Hardware Integrations */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Smartphone size={18} color={Colors.infoBlue} />
          <Text style={styles.cardHeaderTitle}>Device Sensors & Peripherals</Text>
        </View>

        {/* Shake Detection */}
        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>4x Shake Detection</Text>
            <Text style={styles.toggleSub}>
              Instantly triggers SOS when phone is vigorously shaken 4 times
            </Text>
          </View>
          <Switch
            value={isShakeEnabled}
            onValueChange={setShakeEnabled}
            trackColor={{ false: Colors.surfaceBorder, true: Colors.primary }}
          />
        </View>

        {/* Smartwatch Integration */}
        <View style={[styles.toggleRow, { marginTop: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Smartwatch BLE Integration</Text>
            <Text style={styles.toggleSub}>
              {isWatchConnected ? 'Galaxy Watch 6 Connected (Battery: 85% • Heart Rate: 72 bpm)' : 'No smartwatch paired'}
            </Text>
          </View>
          <Switch
            value={isWatchConnected}
            onValueChange={setIsWatchConnected}
            trackColor={{ false: Colors.surfaceBorder, true: Colors.purpleAccent }}
          />
        </View>
      </View>

      {/* 5. Personal Medical & Safety Profile Editor */}
      <View style={styles.sectionCard}>
        <View style={styles.cardHeaderRow}>
          <Shield size={18} color={Colors.primary} />
          <Text style={styles.cardHeaderTitle}>Emergency Profile Details</Text>
        </View>

        <Text style={styles.fieldLabel}>Full Legal Name</Text>
        <TextInput
          style={styles.textInput}
          value={name}
          onChangeText={setName}
          placeholder="Full Name"
          placeholderTextColor={Colors.textMuted}
        />

        <Text style={styles.fieldLabel}>Phone Number</Text>
        <TextInput
          style={styles.textInput}
          value={phone}
          onChangeText={setPhone}
          placeholder="Phone Number"
          placeholderTextColor={Colors.textMuted}
        />

        <Text style={styles.fieldLabel}>Blood Group</Text>
        <TextInput
          style={styles.textInput}
          value={bloodGroup}
          onChangeText={setBloodGroup}
          placeholder="e.g. O+, A+, B+"
          placeholderTextColor={Colors.textMuted}
        />

        <Text style={styles.fieldLabel}>Medical Conditions & Critical Notes</Text>
        <TextInput
          style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
          multiline
          value={emergencyNote}
          onChangeText={setEmergencyNote}
          placeholder="Allergies, asthma, emergency medicine..."
          placeholderTextColor={Colors.textMuted}
        />

        <TouchableOpacity style={styles.saveProfileBtn} onPress={handleSaveProfile} activeOpacity={0.85}>
          {isSaved ? (
            <CheckCircle size={18} color={Colors.textLight} />
          ) : (
            <Save size={18} color={Colors.textLight} />
          )}
          <Text style={styles.saveProfileBtnText}>
            {isSaved ? 'Changes Saved Successfully' : 'Update Safety Profile'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.backgroundDark,
  },
  contentContainer: {
    padding: Spacing.md,
    paddingBottom: 40,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginBottom: Spacing.md,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textLight,
  },
  profilePhone: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  bloodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  bloodBadgeText: {
    fontSize: 11,
    color: Colors.emergencyRed,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cardHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLight,
    flex: 1,
  },
  sectionDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: Spacing.sm,
  },
  modeToggleRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 4,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceDark,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  modeButtonActiveProd: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: Colors.safeGreen,
  },
  modeButtonActiveDemo: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderColor: Colors.warningAmber,
  },
  modeButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modeButtonTextActive: {
    color: Colors.textLight,
  },
  addContactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  addContactBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textLight,
  },
  addContactForm: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: 6,
  },
  textInput: {
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 10,
    color: Colors.textLight,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    fontSize: 13,
    marginBottom: 8,
  },
  addActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  saveContactBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveContactBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLight,
  },
  cancelContactBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceCard,
    alignItems: 'center',
  },
  cancelContactBtnText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  contactTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  primaryBadge: {
    fontSize: 9,
    color: Colors.safeGreen,
    backgroundColor: Colors.safeGreenMuted,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    fontWeight: '700',
  },
  contactNumber: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  contactActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contactCallBtn: {
    padding: 6,
    backgroundColor: Colors.safeGreenMuted,
    borderRadius: Radius.sm,
  },
  contactDeleteBtn: {
    padding: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: Radius.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textLight,
  },
  toggleSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  saveProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 12,
    marginTop: Spacing.md,
  },
  saveProfileBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textLight,
  },
  // Public Service Card
  publicServiceCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    marginBottom: Spacing.md,
  },
  publicServiceTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: Spacing.sm,
  },
  publicServiceIconBadge: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  publicServiceTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textLight,
  },
  freeBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  freeBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    color: Colors.safeGreen,
    letterSpacing: 0.5,
  },
  publicServiceDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 3,
  },
  publicServiceActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
  },
  publicServiceActionBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.safeGreen,
  },
});

