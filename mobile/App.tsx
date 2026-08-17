import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, ActivityIndicator, Image } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Font from 'expo-font';

const Stack = createStackNavigator();
const queryClient = new QueryClient();

function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Winner Walkin</Text>
      <View style={styles.logoContainer}>
        <Image
          source={require('./assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      <Text style={styles.text}>Mobile App Scaffolding Complete</Text>
      <StatusBar style="light" />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    async function loadFonts() {
      await Font.loadAsync({
        'Inter': require('./assets/fonts/Inter-Bold.ttf'),
        'Oswald': require('./assets/fonts/Oswald-Bold.ttf'),
      });
      setFontsLoaded(true);
    }
    loadFonts();
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#D10000" />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home" component={HomeScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d0d0d',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    color: '#D10000',
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Oswald',
    textTransform: 'uppercase',
  },
  logoContainer: {
    marginVertical: 20,
    borderWidth: 4,
    borderColor: '#D10000',
    borderRadius: 24,
    padding: 4,
  },
  logo: {
    width: 192,
    height: 192,
  },
  text: {
    color: '#cccccc',
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'Inter',
  },
  loading: {
    flex: 1,
    backgroundColor: '#0d0d0d',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
