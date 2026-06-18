import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Provider } from 'react-redux';
import { Akkusativ,Home, Dativ, Genitiv, Nominativ, Random, Repeat, Retry, RightHeaderHome, RightHeader, Info, Settings, LeftHeader, AppInitializer } from './app/components';
import { store } from './app/store';
import { ThemeProvider, useTheme } from './app/theme';
import { useTranslation } from './app/i18n/useTranslation';

const Stack = createNativeStackNavigator();

function ThemedApp() {
  const { theme } = useTheme();
  const t = useTranslation();
  const navigationRef = React.useRef();

  return (
    <AppInitializer>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator>
          <Stack.Screen 
            name="Home" 
            component={Home} 
            options={{
              title: t.appTitle,
              headerRight: () => (<RightHeaderHome />),
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Dativ" 
            component={Dativ} 
            options={{
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Akkusativ" 
            component={Akkusativ} 
            options={{
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Genitiv" 
            component={Genitiv} 
            options={{
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Nominativ" 
            component={Nominativ} 
            options={{
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Random" 
            component={Random} 
            options={{
              title: t.randomMix,
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Repeat" 
            component={Repeat} 
            options={{
              title: t.repeatScreenTitle,
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Retry" 
            component={Retry} 
            options={{
              title: t.retryScreenTitle,
              headerRight: () => (<RightHeader />),
              headerBackVisible: true,
              headerTitleAlign: "center",
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Info" 
            component={Info} 
            options={{
              title: t.infoScreenTitle,
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
          <Stack.Screen 
            name="Settings" 
            component={Settings} 
            options={{
              title: t.settingsScreenTitle,
              headerTintColor: theme.headerTitle,
              headerStyle: { backgroundColor: theme.headerBackground },
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </AppInitializer>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </Provider>
  );
}
