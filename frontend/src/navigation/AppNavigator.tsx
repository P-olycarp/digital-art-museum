import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { ArtworkDetailScreen } from '../screens/ArtworkDetailScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { CollectionsScreen } from '../screens/CollectionsScreen';
import { MediumsScreen } from '../screens/MediumsScreen';
import { colors } from '../theme/colors';
import { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const PlaceholderScreen: React.FC<{ title: string; subtitle: string }> = ({
  title,
  subtitle,
}) => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderTitle}>{title}</Text>
    <Text style={styles.placeholderSub}>{subtitle}</Text>
  </View>
);

const MediumsPlaceholder = () => (
  <PlaceholderScreen
    title="Sculptures & Mediums"
    subtitle="Explore works curated by medium and technique."
  />
);
const CollectionsPlaceholder = () => (
  <PlaceholderScreen
    title="Exhibitions & Collections"
    subtitle="Curated thematic galleries across partner museums."
  />
);
const HistoryPlaceholder = () => (
  <PlaceholderScreen
    title="Recently Viewed"
    subtitle="Your gallery viewing history will appear here."
  />
);

const MuseumDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.background,
    text: colors.textPrimary,
    border: colors.borderSubtle,
    primary: colors.accentGold,
  },
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accentGold,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.borderSubtle,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 10, letterSpacing: 0.4 },
        tabBarIcon: ({ color, size, focused }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'library-outline';
          if (route.name === 'Museum') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'Mediums') {
            iconName = focused ? 'shapes' : 'shapes-outline';
          } else if (route.name === 'Collections') {
            iconName = focused ? 'albums' : 'albums-outline';
          } else if (route.name === 'History') {
            iconName = focused ? 'time' : 'time-outline';
          }
          return <Ionicons name={iconName} size={size - 2} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Museum" component={HomeScreen} />
      <Tab.Screen name="Mediums" component={MediumsScreen} />
      <Tab.Screen name="Collections" component={CollectionsScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
    </Tab.Navigator>
  );
}

export const AppNavigator: React.FC = () => (
  <NavigationContainer theme={MuseumDarkTheme}>
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen
        name="ArtworkDetail"
        component={ArtworkDetailScreen}
        options={{ animation: 'fade' }}
      />
      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </Stack.Navigator>
  </NavigationContainer>
);

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 8,
  },
  placeholderTitle: {
    color: colors.textPrimary,
    fontFamily: 'Georgia',
    fontSize: 22,
    textAlign: 'center',
  },
  placeholderSub: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
