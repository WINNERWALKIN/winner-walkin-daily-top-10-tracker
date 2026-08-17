import { registerRootComponent } from 'expo';
import { WebView } from 'react-native-webview';
import { SafeAreaView, StyleSheet, StatusBar } from 'react-native';

function App() {
  const publishedUrl = "https://winner-walkin.replit.app"; // User's published URL

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <WebView 
        source={{ uri: publishedUrl }} 
        style={styles.webview}
        startInLoadingState={true}
        scalesPageToFit={true}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  webview: {
    flex: 1,
  },
});

registerRootComponent(App);
