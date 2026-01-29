import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, List, Button, Divider } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { spacing } from '../../utils/theme';

const ProfileScreen = () => {
  const { user, logout } = useAuth();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium">Profile</Text>
      </View>

      <View style={styles.section}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          Account Information
        </Text>
        <List.Item
          title="Email"
          description={user?.email}
          left={(props) => <List.Icon {...props} icon="email" />}
        />
        <List.Item
          title="User Type"
          description={user?.user_type}
          left={(props) => <List.Icon {...props} icon="account" />}
        />
        <List.Item
          title="Subscription"
          description={user?.subscription_tier}
          left={(props) => <List.Icon {...props} icon="crown" />}
        />
      </View>

      <Divider />

      <View style={styles.section}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          Settings
        </Text>
        <List.Item
          title="Notifications"
          left={(props) => <List.Icon {...props} icon="bell" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="Privacy"
          left={(props) => <List.Icon {...props} icon="shield-account" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
        <List.Item
          title="Help & Support"
          left={(props) => <List.Icon {...props} icon="help-circle" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
        />
      </View>

      <Divider />

      <View style={styles.section}>
        <Button
          mode="outlined"
          onPress={logout}
          icon="logout"
          style={styles.logoutButton}
        >
          Log Out
        </Button>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  section: {
    paddingVertical: spacing.md,
  },
  sectionTitle: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  logoutButton: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
  },
});

export default ProfileScreen;
