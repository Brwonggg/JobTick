import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Button } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { spacing } from '../../utils/theme';

const HomeScreen = () => {
  const { user } = useAuth();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineMedium">Welcome back!</Text>
        <Text variant="bodyLarge" style={styles.subtitle}>
          {user?.email}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge">Quick Stats</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text variant="displaySmall">0</Text>
              <Text variant="bodyMedium">Applications</Text>
            </View>
            <View style={styles.stat}>
              <Text variant="displaySmall">0</Text>
              <Text variant="bodyMedium">Interviews</Text>
            </View>
            <View style={styles.stat}>
              <Text variant="displaySmall">0</Text>
              <Text variant="bodyMedium">Offers</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.cardTitle}>
            AI Resume Tailoring
          </Text>
          <Text variant="bodyMedium" style={styles.cardText}>
            Transform your resume to match any job posting with AI-powered tailoring.
          </Text>
          <Button mode="contained" style={styles.cardButton}>
            Tailor Resume
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text variant="titleLarge" style={styles.cardTitle}>
            Recommended Jobs
          </Text>
          <Text variant="bodyMedium" style={styles.cardText}>
            No jobs recommended yet. Start by creating your master resume.
          </Text>
          <Button mode="outlined" style={styles.cardButton}>
            Browse Jobs
          </Button>
        </Card.Content>
      </Card>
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
  subtitle: {
    color: '#64748B',
    marginTop: spacing.xs,
  },
  card: {
    margin: spacing.md,
    marginTop: 0,
  },
  cardTitle: {
    marginBottom: spacing.sm,
  },
  cardText: {
    color: '#64748B',
    marginBottom: spacing.md,
  },
  cardButton: {
    marginTop: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.lg,
  },
  stat: {
    alignItems: 'center',
  },
});

export default HomeScreen;
