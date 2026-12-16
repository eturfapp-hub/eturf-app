import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { OwnerSettingsScreenProps } from '../../../types/navigation';
import { Colors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { BorderRadius, Spacing } from '../../../theme/spacing';
import { Icon } from '../../../components/ui/Icon';
import { ScreenHeader } from '../../../components/ui/ScreenHeader';
import { DataService } from '../../../services/data.service';
import { ErrorState } from '../../../components/shared/ErrorState';
import { errorMessage } from '../../../utils/errors';
import type { StaffMember, PermissionOption, StaffPermission } from '../../../types/models';
import { checkBDPhone, checkEmail, checkPersonName } from '../../../utils/inputValidation';

type Props = OwnerSettingsScreenProps<'StaffManagement'>;

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function StaffManagementScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [options, setOptions] = useState<PermissionOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Invite modal state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<StaffPermission[]>(['manage_pitches']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Edit permissions modal state
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [editPermissions, setEditPermissions] = useState<StaffPermission[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Success toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const [members, permOptions] = await Promise.all([
        DataService.getStaffMembers(),
        DataService.getPermissionOptions(),
      ]);
      setStaffList(members);
      setOptions(permOptions);
    } catch (e) {
      setLoadError(errorMessage(e, 'Could not load your staff.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const toggleInvitePermission = (key: StaffPermission) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key],
    );
  };

  const toggleEditPermission = (key: StaffPermission) => {
    setEditPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key],
    );
  };

  const handleOpenInvite = () => {
    setName('');
    setEmail('');
    setPhone('');
    setSelectedPermissions(['manage_pitches']);
    setFormError(null);
    setIsInviteOpen(true);
  };

  const handleSubmitInvite = async () => {
    const person = checkPersonName(name, 'Name');
    if (!person.ok) {
      setFormError(person.error);
      return;
    }
    const addr = checkEmail(email);
    if (!addr.ok) {
      setFormError(addr.error);
      return;
    }
    const contact = phone.trim() ? checkBDPhone(phone) : null;
    if (contact && !contact.ok) {
      setFormError(contact.error);
      return;
    }
    if (selectedPermissions.length === 0) {
      setFormError('Please select at least one permission.');
      return;
    }

    try {
      setIsSubmitting(true);
      setFormError(null);
      const newStaff = await DataService.inviteStaffMember({
        name: person.value,
        email: addr.value,
        phone: contact && contact.ok ? `+880${contact.value}` : undefined,
        permissions: selectedPermissions,
      });

      setStaffList((prev) => [newStaff, ...prev]);
      setIsInviteOpen(false);
      showToast(`${newStaff.name} has been invited!`);
    } catch {
      setFormError('Could not invite staff member. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (member: StaffMember) => {
    setEditingStaff(member);
    setEditPermissions([...(member.permissions || [])]);
  };

  const handleSaveEdit = async () => {
    if (!editingStaff) return;
    const staffId = editingStaff.id || editingStaff._id || editingStaff.assignmentId;
    if (!staffId) {
      Alert.alert('Error', 'Invalid staff member identifier.');
      return;
    }
    if (editPermissions.length === 0) {
      Alert.alert('Selection Required', 'Staff member must have at least one permission.');
      return;
    }

    try {
      setIsSavingEdit(true);
      const updated = await DataService.updateStaffPermissions(staffId, editPermissions);
      setStaffList((prev) =>
        prev.map((s) => (s.id === staffId || s._id === staffId ? updated : s)),
      );
      setEditingStaff(null);
      showToast(`Permissions updated for ${updated.name}.`);
    } catch {
      Alert.alert('Error', 'Could not update permissions. Please try again.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleRevoke = (member: StaffMember) => {
    const staffId = member.id || member._id || member.assignmentId;
    if (!staffId) {
      Alert.alert('Error', 'Invalid staff member identifier.');
      return;
    }
    Alert.alert(
      'Revoke Staff Access',
      `Are you sure you want to remove ${member.name}? They will immediately lose access to your turf management panel.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke Access',
          style: 'destructive',
          onPress: async () => {
            try {
              await DataService.revokeStaffMember(staffId);
              setStaffList((prev) => prev.filter((s) => s.id !== staffId && s._id !== staffId));
              showToast(`Access revoked for ${member.name}.`);
            } catch {
              Alert.alert('Error', 'Could not revoke staff access. Please try again.');
            }
          },
        },
      ],
    );
  };

  const getPermissionLabel = (key: StaffPermission) => {
    const opt = options.find((o) => o.key === key);
    return opt?.label ?? key.replace(/_/g, ' ');
  };

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top }}>
        <ScreenHeader title="Staff & Team" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: Spacing[4], paddingBottom: insets.bottom + Spacing[10] }}
      >
        {/* Toast Notification */}
        {toastMessage ? (
          <View style={styles.toastBanner}>
            <Icon name="checkmark-circle" size={18} color="#059669" />
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        ) : null}

        {/* Section Intro */}
        <Text style={styles.sectionChip}>TEAM & ACCESS CONTROL</Text>
        <Text style={styles.headline}>
          Manage your <Text style={{ color: Colors.primary }}>turf staff</Text> & roles.
        </Text>

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Icon name="information-circle-outline" size={20} color={Colors.primary} />
          <Text style={styles.infoBannerText}>
            Staff members sign in using their registered email via one-time passwords (OTP) to manage their delegated duties.
          </Text>
        </View>

        {/* Primary Action Button */}
        <TouchableOpacity style={styles.inviteCtaBtn} onPress={handleOpenInvite} activeOpacity={0.8}>
          <Icon name="add" size={20} color="#fff" />
          <Text style={styles.inviteCtaText}>Invite Staff Member</Text>
        </TouchableOpacity>

        {/* Staff List Header */}
        <View style={styles.listHeaderRow}>
          <Text style={styles.subSectionTitle}>Staff Members</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{staffList.length}</Text>
          </View>
        </View>

        {/* List Content */}
        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadData} />
        ) : staffList.length === 0 ? (
          <View style={styles.emptyCard}>
            <Icon name="people-outline" size={36} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No Staff Members Added</Text>
            <Text style={styles.emptySub}>
              Delegate match operations, pricing requests, and reviews to your team members.
            </Text>
          </View>
        ) : (
          staffList.map((member, index) => {
            const memberKey = member.id || member._id || member.assignmentId || `staff-${index}`;
            return (
              <View key={memberKey} style={styles.memberCard}>
                {/* Member Top Row */}
                <View style={styles.memberTopRow}>
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>{member.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.memberMeta}>
                    <Text style={styles.memberName}>{member.name}</Text>
                    <Text style={styles.memberDate}>Added on {formatDate(member.createdAt)}</Text>
                  </View>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Revoke staff access"
                    style={styles.revokeBtn}
                    onPress={() => handleRevoke(member)}
                    activeOpacity={0.7}
                  >
                    <Icon name="close" size={16} color="#DC2626" />
                  </TouchableOpacity>
                </View>

                {/* Contact Information */}
                <View style={styles.contactRow}>
                  <View style={styles.contactItem}>
                    <Icon name="mail-outline" size={14} color={Colors.textTertiary} />
                    <Text style={styles.contactText}>{member.email}</Text>
                  </View>
                  {member.phone ? (
                    <View style={styles.contactItem}>
                      <Icon name="call-outline" size={14} color={Colors.textTertiary} />
                      <Text style={styles.contactText}>{member.phone}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.cardDivider} />

                {/* Permissions Tags */}
                <Text style={styles.permSectionLabel}>DELEGATED PERMISSIONS</Text>
                <View style={styles.permTagsWrap}>
                  {(member.permissions || []).map((perm, pIdx) => (
                    <View key={`${perm}-${pIdx}`} style={styles.permTag}>
                      <Icon name="checkmark" size={10} color={Colors.primary} />
                      <Text style={styles.permTagText}>{getPermissionLabel(perm)}</Text>
                    </View>
                  ))}
                </View>

                {/* Bottom Actions */}
                <TouchableOpacity
                  style={styles.editPermBtn}
                  onPress={() => handleOpenEdit(member)}
                  activeOpacity={0.7}
                >
                  <Icon name="options-outline" size={15} color={Colors.primary} />
                  <Text style={styles.editPermText}>Edit Permissions</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Invite Staff Modal */}
      <Modal
        visible={isInviteOpen}
        transparent
        animationType="slide"
        onRequestClose={() => !isSubmitting && setIsInviteOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => !isSubmitting && setIsInviteOpen(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Invite Staff Member</Text>
                <Text style={styles.modalSub}>Assign team roles and delegated access.</Text>
              </View>
              <TouchableOpacity onPress={() => setIsInviteOpen(false)} disabled={isSubmitting}>
                <Icon name="close" size={24} color={Colors.textTertiary} />
              </TouchableOpacity>
            </View>

            {formError ? (
              <View style={styles.errorBox}>
                <Icon name="alert-circle" size={16} color="#DC2626" />
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              {/* Name */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Full Name</Text>
                <TextInput accessibilityLabel="Staff name"
                  style={styles.inputBox}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Tanvir Hossain"
                  placeholderTextColor={Colors.textTertiary}
                  editable={!isSubmitting}
                />
              </View>

              {/* Email */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Email Address (For Login)</Text>
                <TextInput accessibilityLabel="Staff email address"
                  style={styles.inputBox}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="e.g. tanvir@gmail.com"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isSubmitting}
                />
              </View>

              {/* Phone */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Phone Number (Optional)</Text>
                <TextInput accessibilityLabel="Staff phone number"
                  style={styles.inputBox}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="e.g. +880 1819 234567"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="phone-pad"
                  editable={!isSubmitting}
                />
              </View>

              {/* Permissions Selector */}
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Delegated Permissions</Text>
                {options.map((opt, oIdx) => {
                  const isChecked = selectedPermissions.includes(opt.key);
                  return (
                    <TouchableOpacity
                      key={opt.key || `perm-invite-${oIdx}`}
                      style={[styles.permChoiceCard, isChecked && styles.permChoiceCardActive]}
                      onPress={() => toggleInvitePermission(opt.key)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.checkboxBox, isChecked && styles.checkboxBoxActive]}>
                        {isChecked ? <Icon name="checkmark" size={12} color="#fff" /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.permChoiceTitle}>{opt.label}</Text>
                        <Text style={styles.permChoiceDesc}>{opt.description}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, isSubmitting && styles.modalSubmitBtnDisabled]}
              onPress={handleSubmitInvite}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.modalSubmitText}>Send Staff Invitation</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Permissions Modal */}
      <Modal
        visible={Boolean(editingStaff)}
        transparent
        animationType="slide"
        onRequestClose={() => !isSavingEdit && setEditingStaff(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => !isSavingEdit && setEditingStaff(null)}
          />
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + Spacing[4] }]}>
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Edit Permissions</Text>
                <Text style={styles.modalSub}>{editingStaff?.name}</Text>
              </View>
              <TouchableOpacity onPress={() => setEditingStaff(null)} disabled={isSavingEdit}>
                <Icon name="close" size={24} color={Colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>Modify Delegated Roles</Text>
                {options.map((opt, oIdx) => {
                  const isChecked = editPermissions.includes(opt.key);
                  return (
                    <TouchableOpacity
                      key={opt.key || `perm-edit-${oIdx}`}
                      style={[styles.permChoiceCard, isChecked && styles.permChoiceCardActive]}
                      onPress={() => toggleEditPermission(opt.key)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.checkboxBox, isChecked && styles.checkboxBoxActive]}>
                        {isChecked ? <Icon name="checkmark" size={12} color="#fff" /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.permChoiceTitle}>{opt.label}</Text>
                        <Text style={styles.permChoiceDesc}>{opt.description}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalSubmitBtn, isSavingEdit && styles.modalSubmitBtnDisabled]}
              onPress={handleSaveEdit}
              disabled={isSavingEdit}
              activeOpacity={0.8}
            >
              {isSavingEdit ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.modalSubmitText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.pageBg },

  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    marginBottom: Spacing[4],
  },
  toastText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: '#065F46',
  },

  sectionChip: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 1.4,
    marginBottom: Spacing[1],
  },
  headline: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: Spacing[4],
  },

  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[3],
    backgroundColor: Colors.primaryLight,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    marginBottom: Spacing[4],
  },
  infoBannerText: {
    flex: 1,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.primaryDark,
    lineHeight: 18,
  },

  inviteCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing[4],
    marginBottom: Spacing[5],
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  inviteCtaText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },

  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  subSectionTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.textPrimary,
  },
  countBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  countBadgeText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },

  loadingWrap: {
    paddingVertical: Spacing[6],
    alignItems: 'center',
  },

  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing[8],
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: Spacing[2],
    paddingHorizontal: Spacing[4],
  },
  emptyTitle: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
    marginTop: Spacing[1],
  },
  emptySub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
    textAlign: 'center',
    lineHeight: 18,
  },

  memberCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: Spacing[3],
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing[3],
  },
  avatarBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing[3],
  },
  avatarText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.primary,
  },
  memberMeta: { flex: 1 },
  memberName: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  memberDate: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
    marginTop: 1,
  },
  revokeBtn: {
    padding: 6,
    borderRadius: BorderRadius.md,
    backgroundColor: '#FEF2F2',
  },

  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[3],
    marginBottom: Spacing[3],
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactText: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 11,
    color: Colors.textSecondary,
  },

  cardDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginBottom: Spacing[3],
  },

  permSectionLabel: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: 9,
    color: Colors.textTertiary,
    letterSpacing: 0.8,
    marginBottom: Spacing[2],
  },
  permTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing[1.5],
    marginBottom: Spacing[3],
  },
  permTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing[2.5],
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  permTagText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.textSecondary,
  },

  editPermBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing[2],
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.pageBg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  editPermText: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.primary,
  },

  // Modals
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    alignSelf: 'center',
    marginBottom: Spacing[3],
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing[3],
  },
  modalTitle: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.xl,
    color: Colors.textPrimary,
  },
  modalSub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: BorderRadius.lg,
    padding: Spacing[2.5],
    marginBottom: Spacing[3],
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: '#DC2626',
    flex: 1,
  },
  fieldWrap: { marginBottom: Spacing[3] },
  fieldLabel: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.xs,
    color: Colors.textSecondary,
    marginBottom: Spacing[1.5],
  },
  inputBox: {
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingHorizontal: Spacing[3],
    minHeight: 46,
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textPrimary,
  },
  permChoiceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing[2.5],
    backgroundColor: Colors.pageBg,
    borderRadius: BorderRadius.xl,
    padding: Spacing[3],
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    marginBottom: Spacing[2],
  },
  permChoiceCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxBoxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  permChoiceTitle: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.xs,
    color: Colors.textPrimary,
  },
  permChoiceDesc: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: 10,
    color: Colors.textTertiary,
    marginTop: 1,
    lineHeight: 14,
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing[2],
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing[4],
    marginTop: Spacing[3],
  },
  modalSubmitBtnDisabled: { opacity: 0.5 },
  modalSubmitText: {
    fontFamily: Typography.Fonts.bodyBold,
    fontSize: Typography.fontSize.sm,
    color: '#fff',
  },
});
