import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, FlatList, Modal, Pressable, ActivityIndicator, Alert } from 'react-native';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { db } from '../../services/firebase';
import { useAppPalette } from '../../theme';

const roles = {
  administrador: 'Administrador',
  editor: 'Editor',
  visualizador: 'Visualizador',
};
type Role = keyof typeof roles;
type UserRow = { id: string; email?: string; role?: Role };

export default function AdminUsuariosScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<UserRow>();
  const [role, setRole] = useState<Role>();
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'usersPublic'));
      setUsers(snap.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
      setError('');
    } catch {
      setError('No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadUsers(); }, []);

  const close = () => {
    if (!saving) setSelected(undefined);
  };

  const updateRole = async () => {
    if (!selected || !role || role === selected.role || saving) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'usersPublic', selected.id), { role });
      setSelected(undefined);
      void loadUsers();
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el rol.');
    } finally {
      setSaving(false);
    }
  };

  const renderItem = ({ item }: { item: UserRow }) => (
    <View style={[styles.card, styles.row]}>
      <View style={styles.iconBox}><Ionicons name="person-outline" size={22} color={theme.accent} /></View>
      <View style={styles.grow}>
        <Text style={styles.label}>{item.email || 'Sin correo'}</Text>
        <Text style={styles.muted}>{item.role ? roles[item.role] ?? item.role : 'Rol desconocido'}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={'Cambiar rol de ' + (item.email || 'usuario')}
        style={({ pressed }) => [styles.iconBox, pressed && styles.pressed]}
        onPress={() => { setSelected(item); setRole(item.role); }}>
        <Ionicons name="create-outline" size={21} color={theme.accent} />
      </Pressable>
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList data={users} keyExtractor={(item) => item.id} renderItem={renderItem}
        contentContainerStyle={[styles.content, { paddingBottom: 32 }]}
        ListHeaderComponent={
          <View style={[styles.card, styles.row]}>
            <Text style={[styles.muted, styles.grow]}>{users.length === 1 ? '1 usuario' : `${users.length} usuarios`}</Text>
            <ManagementButton styles={styles} title="Actualizar usuarios" icon="refresh-outline" disabled={loading} onPress={() => void loadUsers()} />
          </View>
        }
        ListEmptyComponent={loading ? <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando usuarios" />
          : <ManagementNotice styles={styles} icon="people-outline" text={error || 'No hay usuarios registrados.'} />}
      />
      <Modal visible={!!selected} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
          <ManagementPage styles={styles}>
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.heading}>Cambiar rol</Text>
              <Text style={styles.muted}>{selected?.email || 'Usuario sin correo'}</Text>
              <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="Roles disponibles">
                {(Object.keys(roles) as Role[]).map((option) => (
                  <Pressable key={option} accessibilityRole="radio" accessibilityLabel={roles[option]}
                    aria-checked={role === option} disabled={saving} onPress={() => setRole(option)}
                    style={({ pressed }) => [styles.button, role === option ? styles.primary : styles.secondary, pressed && styles.pressed]}>
                    <Ionicons name={role === option ? 'radio-button-on' : 'radio-button-off'} size={18} color={role === option ? '#ffffff' : theme.accent} />
                    <Text style={[styles.buttonText, role === option && styles.primaryText]}>{roles[option]}</Text>
                  </Pressable>
                ))}
              </View>
              <ManagementButton styles={styles} title={saving ? 'Guardando…' : 'Guardar rol'} icon="save-outline" variant="primary"
                disabled={!role || role === selected?.role} busy={saving} onPress={updateRole} />
              <ManagementButton styles={styles} title="Cancelar" disabled={saving} onPress={close} />
            </View>
          </ManagementPage>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
