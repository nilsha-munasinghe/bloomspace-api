import React, { useEffect, useMemo, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  Alert,
  Image,
  ImageBackground,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const flowers = [
  {
    id: 'rose',
    name: 'Garden Rose',
    subtitle: 'Romantic • Full sun',
    category: 'Outdoor',
    scientificName: 'Rosa',
    description: 'Roses are popular ornamental flowers known for their layered petals and fragrance. They are available in many colours and varieties.',
    sunlight: 'At least 6 hours of direct sunlight',
    watering: 'Water deeply when the top soil begins to feel dry. Avoid keeping the roots waterlogged.',
    care: 'Prune faded flowers and provide good air circulation to help keep the plant healthy.',
    image: 'https://images.unsplash.com/photo-1494972308805-463bc619d34e?w=900',
  },
  {
    id: 'orchid',
    name: 'Phalaenopsis Orchid',
    subtitle: 'Elegant • Indirect light',
    category: 'Indoor',
    scientificName: 'Phalaenopsis',
    description: 'Phalaenopsis orchids are graceful flowering plants often grown indoors. Their blooms can last for several weeks with suitable care.',
    sunlight: 'Bright, indirect light',
    watering: 'Water when the potting medium is nearly dry. Let excess water drain away.',
    care: 'Use a well-draining orchid mix and avoid leaving water in the crown of the leaves.',
    image: 'https://images.unsplash.com/photo-1566907225472-514a3c9e7c9b?w=900',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    subtitle: 'Cheerful • Full sun',
    category: 'Outdoor',
    scientificName: 'Helianthus annuus',
    description: 'Sunflowers are cheerful annual plants that produce large flower heads and are loved by pollinators.',
    sunlight: 'Full sun, around 6–8 hours daily',
    watering: 'Water regularly while young and during dry periods. Water the soil rather than the leaves.',
    care: 'Grow in fertile, well-draining soil and support tall varieties when needed.',
    image: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900',
  },
  {
    id: 'lily',
    name: 'Pink Lily',
    subtitle: 'Graceful • Bright light',
    category: 'Indoor',
    scientificName: 'Lilium',
    description: 'Lilies are elegant flowering plants with striking blooms. Many varieties grow well in bright locations with good drainage.',
    sunlight: 'Bright light; requirements vary by variety',
    watering: 'Keep soil lightly moist during active growth, without allowing it to become waterlogged.',
    care: 'Remove faded flowers and keep the foliage until it naturally yellows.',
    image: 'https://images.unsplash.com/photo-1520763185298-1b434c9196c0?w=900',
  },
  {
    id: 'hibiscus',
    name: 'Tropical Hibiscus',
    subtitle: 'Vibrant • Full sun',
    category: 'Tropical',
    scientificName: 'Hibiscus rosa-sinensis',
    description: 'Tropical hibiscus is a flowering shrub with large, colourful blooms that bring a bright look to warm-climate gardens.',
    sunlight: 'At least 6 hours of direct sunlight',
    watering: 'Water thoroughly when the surface of the soil starts to dry. Increase attention during hot, dry weather.',
    care: 'Use well-draining soil and prune lightly to encourage a bushy shape.',
    image: 'https://images.unsplash.com/photo-1597055181300-e3633a917d4f?w=900',
  },
  {
    id: 'jasmine',
    name: 'Jasmine',
    subtitle: 'Fragrant • Bright light',
    category: 'Tropical',
    scientificName: 'Jasminum',
    description: 'Jasmine is loved for its delicate flowers and sweet fragrance. Different jasmine species grow as shrubs or climbers.',
    sunlight: 'Bright light; many varieties enjoy some direct sun',
    watering: 'Water when the upper layer of soil begins to dry, adjusting for the season.',
    care: 'Provide support for climbing varieties and trim after flowering when appropriate.',
    image: 'https://images.unsplash.com/photo-1593691509543-c55fb32e5cee?w=900',
  },
  {
    id: 'marigold',
    name: 'Marigold',
    subtitle: 'Easy to grow • Sunny spots',
    category: 'Outdoor',
    scientificName: 'Tagetes',
    description: 'Marigolds are cheerful, easy-to-grow annual flowers that add warm shades of yellow and orange to garden beds and pots.',
    sunlight: 'Full sun',
    watering: 'Water at the base when the soil begins to dry; avoid constantly soggy soil.',
    care: 'Remove spent blooms regularly to encourage more flowers.',
    image: 'https://images.unsplash.com/photo-1508610048659-a06b669e3321?w=900',
  },
  {
    id: 'anthurium',
    name: 'Anthurium',
    subtitle: 'Tropical • Indirect light',
    category: 'Indoor',
    scientificName: 'Anthurium andraeanum',
    description: 'Anthuriums are tropical houseplants known for glossy leaves and long-lasting, heart-shaped colourful spathes.',
    sunlight: 'Bright, indirect light',
    watering: 'Water when the top few centimetres of potting mix feel dry.',
    care: 'Keep in a warm, humid spot and use a loose, well-draining potting mix.',
    image: 'https://images.unsplash.com/photo-1597055181300-e3633a917d4f?w=900',
  },
];

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

const categories = [
  { name: 'All', icon: '✿' },
  { name: 'Indoor', icon: '🪴' },
  { name: 'Outdoor', icon: '🌷' },
  { name: 'Tropical', icon: '🌺' },
];

export default function App() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favorites, setFavorites] = useState([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [identificationHistory, setIdentificationHistory] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState('Home');
  const [selectedFlower, setSelectedFlower] = useState(null);
  const [identifyModalVisible, setIdentifyModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [identifyLoading, setIdentifyLoading] = useState(false);
  const [identificationResult, setIdentificationResult] = useState(null);
  const [identificationError, setIdentificationError] = useState('');
  const [careGuideVisible, setCareGuideVisible] = useState(false);
  const [profileVisible, setProfileVisible] = useState(false);
  const [authVisible, setAuthVisible] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasswordVisible, setAuthPasswordVisible] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [careReminders, setCareReminders] = useState([]);
  const [remindersLoaded, setRemindersLoaded] = useState(false);
  const [reminderModalVisible, setReminderModalVisible] = useState(false);
  const [reminderFlowerId, setReminderFlowerId] = useState('rose');
  const [reminderTask, setReminderTask] = useState('Watering');
  const [reminderFrequency, setReminderFrequency] = useState('Daily');
  const [reminderTime, setReminderTime] = useState('08:00');
  const [weatherCity, setWeatherCity] = useState('Kalutara');
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  const visibleFlowers = useMemo(() => {
    return flowers.filter((flower) => {
      const searchTerm = search.trim().toLowerCase();
      const matchesSearch =
        flower.name.toLowerCase().includes(searchTerm) ||
        flower.scientificName.toLowerCase().includes(searchTerm);
      const matchesCategory =
        selectedCategory === 'All' || flower.category === selectedCategory;
      const matchesFavorites = activeTab !== 'Favorites' || favorites.includes(flower.id);
      return matchesSearch && matchesCategory && matchesFavorites;
    });
  }, [search, selectedCategory, activeTab, favorites]);

  const toggleFavorite = (id) => {
    setFavorites((current) => {
      const updated = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      return updated;
    });
  };

  const openIdentify = () => setIdentifyModalVisible(true);

  const openAuth = (mode = 'login') => {
    setAuthMode(mode);
    setAuthError('');
    setAuthPasswordVisible(false);
    setAuthVisible(true);
  };

  const saveAuthToken = async (token) => {
    if (Platform.OS === 'web') return AsyncStorage.setItem('bloomspace:auth-token:v1', token);
    return SecureStore.setItemAsync('bloomspace.auth-token.v1', token);
  };

  const readAuthToken = async () => {
    if (Platform.OS === 'web') return AsyncStorage.getItem('bloomspace:auth-token:v1');
    return SecureStore.getItemAsync('bloomspace.auth-token.v1');
  };

  const clearAuthToken = async () => {
    if (Platform.OS === 'web') return AsyncStorage.removeItem('bloomspace:auth-token:v1');
    return SecureStore.deleteItemAsync('bloomspace.auth-token.v1');
  };

  const submitAuthForm = async () => {
    const email = authEmail.trim().toLowerCase();
    if (!API_BASE_URL) {
      setAuthError('Backend URL is missing. Add EXPO_PUBLIC_API_URL to mobile/.env before signing in.');
      return;
    }
    if (authMode === 'signup' && authName.trim().length < 2) {
      setAuthError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (authPassword.length < 8) {
      setAuthError('Your password must contain at least 8 characters.');
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const payload = authMode === 'signup'
        ? { fullName: authName.trim(), email, password: authPassword }
        : { email, password: authPassword };
      const response = await fetch(API_BASE_URL.replace(/\/$/, '') + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setAuthError(result.message || 'Could not sign in. Please try again.');
        return;
      }
      if (!result.token || !result.user) {
        setAuthError('The server response was incomplete. Please try again.');
        return;
      }
      await saveAuthToken(result.token);
      setAuthUser(result.user);
      setAuthPassword('');
      setAuthError('');
      setAuthVisible(false);
      Alert.alert(authMode === 'signup' ? 'Welcome to BloomSpace 🌸' : 'Welcome back 🌷', authMode === 'signup' ? 'Your account has been created.' : 'You are now signed in.');
    } catch (_error) {
      setAuthError('Could not connect to BloomSpace. Check your backend URL and internet connection.');
    } finally {
      setAuthLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await clearAuthToken();
      setAuthUser(null);
      setAuthPassword('');
      Alert.alert('Signed out', 'You have safely signed out of BloomSpace.');
    } catch (_error) {
      Alert.alert('Could not sign out', 'Please try again.');
    }
  };

  const openReminderModal =  const openReminderModal = (flower = null) => {
    setReminderFlowerId(flower ? flower.id : 'rose');
    setReminderTask('Watering');
    setReminderFrequency('Daily');
    setReminderTime('08:00');
    setReminderModalVisible(true);
  };

  const addCareReminder = async () => {
    const flower = flowers.find((item) => item.id === reminderFlowerId);
    if (!flower) return;

    try {
      let notificationId = null;
      if (Platform.OS !== 'web') {
        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('plant-care', {
            name: 'Plant care reminders',
            importance: Notifications.AndroidImportance.DEFAULT,
          });
        }
        const currentPermission = await Notifications.getPermissionsAsync();
        let permissionStatus = currentPermission.status;
        if (permissionStatus !== 'granted') {
          const requested = await Notifications.requestPermissionsAsync();
          permissionStatus = requested.status;
        }
        if (permissionStatus !== 'granted') {
          Alert.alert('Notifications are turned off', 'Allow notifications for BloomSpace in your device settings to receive care reminders.');
          return;
        }

        const [hour, minute] = reminderTime.split(':').map(Number);
        const trigger = reminderFrequency === 'Weekly'
          ? {
              type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
              weekday: new Date().getDay() + 1,
              hour,
              minute,
            }
          : {
              type: Notifications.SchedulableTriggerInputTypes.DAILY,
              hour,
              minute,
            };
        notificationId = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'BloomSpace plant care 🌿',
            body: reminderTask + ' reminder for ' + flower.name + '. Check what your flower needs today.',
            data: { flowerId: flower.id, task: reminderTask },
          },
          trigger,
        });
      }

      const reminder = {
        id: String(Date.now()),
        flowerId: flower.id,
        flowerName: flower.name,
        task: reminderTask,
        frequency: reminderFrequency,
        time: reminderTime,
        notificationId,
        createdAt: new Date().toISOString(),
      };
      setCareReminders((current) => [reminder, ...current]);
      setReminderModalVisible(false);
      Alert.alert(
        'Reminder saved 🌸',
        Platform.OS === 'web'
          ? 'Your reminder is saved in this app. Device notifications are available in the mobile app.'
          : 'BloomSpace will remind you ' + reminderFrequency.toLowerCase() + ' at ' + (reminderTime === '08:00' ? '8:00 AM' : '5:00 PM') + '.'
      );
    } catch (error) {
      Alert.alert('Could not set reminder', 'Please try again. Check that BloomSpace notifications are enabled.');
    }
  };

  const removeCareReminder = async (reminder) => {
    try {
      if (reminder.notificationId && Platform.OS !== 'web') {
        await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);
      }
      setCareReminders((current) => current.filter((item) => item.id !== reminder.id));
    } catch (error) {
      Alert.alert('Could not remove reminder', 'Please try again.');
    }
  };

  const getWeatherAdvice = (current) => {
    const code = current.weather_code;
    const temperature = current.temperature_2m;
    const rain = current.precipitation;
    if (rain > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
      return {
        title: 'Rainy weather care',
        message: 'Check the soil before watering today. Move delicate potted flowers under shelter and make sure pots can drain well.',
        icon: '🌧️',
      };
    }
    if (temperature >= 32) {
      return {
        title: 'A warm day for your blooms',
        message: 'Check pots more often for dry soil. Water near the base in the cooler morning or evening, and protect sensitive plants from harsh afternoon sun.',
        icon: '☀️',
      };
    }
    if ([0, 1].includes(code)) {
      return {
        title: 'A bright day in the garden',
        message: 'Good light can help sun-loving flowers. Check each plant’s sunlight needs and avoid watering unless the soil feels dry.',
        icon: '🌤️',
      };
    }
    return {
      title: 'Gentle care for today',
      message: 'Check soil moisture and leaf condition. Water only when needed and keep plants in the light conditions they prefer.',
      icon: '🌿',
    };
  };

  const loadWeather = async () => {
    const city = weatherCity.trim();
    if (!city) {
      setWeatherError('Please enter a city or town name.');
      return;
    }
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const geoResponse = await fetch(
        'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(city) + '&count=1&language=en&format=json'
      );
      if (!geoResponse.ok) throw new Error('Location search failed');
      const geoData = await geoResponse.json();
      if (!geoData.results || geoData.results.length === 0) {
        setWeather(null);
        setWeatherError('We could not find that place. Check the spelling and try again.');
        return;
      }
      const place = geoData.results[0];
      const weatherResponse = await fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=' + place.latitude + '&longitude=' + place.longitude + '&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&timezone=auto'
      );
      if (!weatherResponse.ok) throw new Error('Weather service unavailable');
      const weatherData = await weatherResponse.json();
      setWeather({
        city: place.name + (place.admin1 ? ', ' + place.admin1 : ''),
        country: place.country || '',
        current: weatherData.current,
        units: weatherData.current_units,
      });
    } catch (error) {
      setWeatherError('Weather could not be loaded right now. Please check your internet connection and try again.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const getWeatherDescription = (code) => {
    if (code === 0) return 'Clear sky';
    if ([1, 2].includes(code)) return 'Mainly clear / partly cloudy';
    if (code === 3) return 'Overcast';
    if ([45, 48].includes(code)) return 'Foggy';
    if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
    if ([61, 63, 65, 66, 67].includes(code)) return 'Rain';
    if ([71, 73, 75, 77].includes(code)) return 'Snow';
    if ([80, 81, 82].includes(code)) return 'Rain showers';
    if ([95, 96, 99].includes(code)) return 'Thunderstorm';
    return 'Current conditions';
  };

  useEffect(() => {
    let isMounted = true;
    const restoreSession = async () => {
      try {
        const token = await readAuthToken();
        if (!token || !API_BASE_URL) return;
        const response = await fetch(API_BASE_URL.replace(/\/$/, '') + '/api/auth/me', {
          headers: { Authorization: 'Bearer ' + token },
        });
        if (!response.ok) {
          await clearAuthToken();
          return;
        }
        const result = await response.json();
        if (isMounted && result.user) setAuthUser(result.user);
      } catch (_error) {
        // Preserve the token during temporary network outages.
      }
    };
    restoreSession();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadSavedFavorites = async () => {
      try {
        const [storedFavorites, storedHistory, storedReminders] = await Promise.all([
          AsyncStorage.getItem('bloomspace:favorites:v1'),
          AsyncStorage.getItem('bloomspace:identification-history:v1'),
          AsyncStorage.getItem('bloomspace:care-reminders:v1'),
        ]);
        if (isMounted && storedFavorites) {
          const parsedFavorites = JSON.parse(storedFavorites);
          if (Array.isArray(parsedFavorites)) {
            const validFavorites = parsedFavorites.filter((id) =>
              flowers.some((flower) => flower.id === id)
            );
            setFavorites(validFavorites);
          }
        }
        if (isMounted && storedHistory) {
          const parsedHistory = JSON.parse(storedHistory);
          if (Array.isArray(parsedHistory)) {
            setIdentificationHistory(parsedHistory.slice(0, 20));
          }
        }
        if (isMounted && storedReminders) {
          const parsedReminders = JSON.parse(storedReminders);
          if (Array.isArray(parsedReminders)) {
            setCareReminders(parsedReminders.filter((item) =>
              item && item.id && flowers.some((flower) => flower.id === item.flowerId)
            ));
          }
        }
      } catch (error) {
        console.warn('Could not load saved BloomSpace favorites:', error);
      } finally {
        if (isMounted) {
          setFavoritesLoaded(true);
          setHistoryLoaded(true);
          setRemindersLoaded(true);
        }
      }
    };

    loadSavedFavorites();
    loadWeather();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!favoritesLoaded) return;
    AsyncStorage.setItem('bloomspace:favorites:v1', JSON.stringify(favorites))
      .catch((error) => console.warn('Could not save BloomSpace favorites:', error));
  }, [favorites, favoritesLoaded]);

  useEffect(() => {
    if (!historyLoaded) return;
    AsyncStorage.setItem('bloomspace:identification-history:v1', JSON.stringify(identificationHistory))
      .catch((error) => console.warn('Could not save BloomSpace identification history:', error));
  }, [identificationHistory, historyLoaded]);

  useEffect(() => {
    if (!remindersLoaded) return;
    AsyncStorage.setItem('bloomspace:care-reminders:v1', JSON.stringify(careReminders))
      .catch((error) => console.warn('Could not save BloomSpace care reminders:', error));
  }, [careReminders, remindersLoaded]);

  useEffect(() => {
    if (!identificationResult || !selectedImage || !historyLoaded) return;
    const firstMatch = (identificationResult.results || [])[0];
    const species = firstMatch?.species || {};
    const commonName = (species.commonNames || [])[0] || 'Unknown flower';
    const scientificName = species.scientificNameWithoutAuthor || species.scientificName || identificationResult.bestMatch || 'Unknown species';
    const entry = {
      id: String(Date.now()),
      image: selectedImage,
      commonName,
      scientificName,
      score: firstMatch?.score || 0,
      createdAt: new Date().toISOString(),
    };
    setIdentificationHistory((current) => [entry, ...current].slice(0, 20));
  }, [identificationResult, selectedImage, historyLoaded]);

  const chooseImage = async (source) => {
    try {
      let result;
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Camera permission needed', 'Please allow camera access in your device settings to take a flower photo.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.9,
        });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Photo permission needed', 'Please allow photo library access to choose a flower image.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.9,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedImage(result.assets[0].uri);
        setIdentificationResult(null);
        setIdentificationError('');
      }
    } catch (error) {
      Alert.alert('Something went wrong', 'We could not open your camera or photo library. Please try again.');
    }
  };

  const identifyFlower = async () => {
    if (!selectedImage) {
      setIdentificationError('Please take or choose a flower photo first.');
      return;
    }
    if (!API_BASE_URL) {
      setIdentificationError('The BloomSpace AI service is not connected yet. The backend URL must be added to the app environment.');
      return;
    }

    setIdentifyLoading(true);
    setIdentificationError('');
    setIdentificationResult(null);

    try {
      const extension = selectedImage.split('.').pop().split('?')[0].toLowerCase();
      const mimeType = extension === 'png' ? 'image/png' : 'image/jpeg';
      const formData = new FormData();
      formData.append('image', {
        uri: selectedImage,
        name: extension === 'png' ? 'flower-photo.png' : 'flower-photo.jpg',
        type: mimeType,
      });

      const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const response = await fetch(baseUrl + '/api/identify', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Flower identification failed. Please try again.');
      }
      setIdentificationResult(data);
    } catch (error) {
      setIdentificationError(error.message || 'Could not identify this flower. Please try again.');
    } finally {
      setIdentifyLoading(false);
    }
  };

  const renderIdentificationResult = () => {
    if (identifyLoading) {
      return (
        <View style={styles.aiResultCard}>
          <Text style={styles.aiResultTitle}>🌿  Looking at your flower...</Text>
          <Text style={styles.aiResultText}>BloomSpace AI is comparing your photo with plant species.</Text>
        </View>
      );
    }
    if (identificationError) {
      return (
        <View style={styles.aiErrorCard}>
          <Text style={styles.aiErrorText}>{identificationError}</Text>
        </View>
      );
    }
    if (!identificationResult) return null;

    const topResults = (identificationResult.results || []).slice(0, 3);
    return (
      <View style={styles.aiResultCard}>
        <Text style={styles.aiResultEyebrow}>AI IDENTIFICATION</Text>
        <Text style={styles.aiResultTitle}>Possible flower match</Text>
        {topResults.length ? topResults.map((item, index) => {
          const species = item.species || {};
          const commonName = (species.commonNames || [])[0] || 'Common name unavailable';
          const scientificName = species.scientificNameWithoutAuthor || species.scientificName || identificationResult.bestMatch || 'Unknown species';
          return (
            <View key={scientificName + index} style={styles.aiSpeciesRow}>
              <View style={styles.aiSpeciesCopy}>
                <Text style={styles.aiSpeciesName}>{commonName}</Text>
                <Text style={styles.aiSpeciesScientific}>{scientificName}</Text>
              </View>
              <Text style={styles.aiConfidence}>{Math.round((item.score || 0) * 100)}%</Text>
            </View>
          );
        }) : (
          <Text style={styles.aiResultText}>No likely species were returned. Try a clearer close-up photo.</Text>
        )}
        <Text style={styles.aiDisclaimer}>AI suggestions are estimates. Check the flower details before relying on a match.</Text>
      </View>
    );
  };

  const selectTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'Camera') {
      openIdentify();
    } else if (tab === 'Explore') {
      setSearch('');
      setSelectedCategory('All');
    } else if (tab === 'Home') {
      setSearch('');
      setSelectedCategory('All');
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF9F5" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {activeTab === 'Home' ? (
          <>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.eyebrow}>YOUR LITTLE GARDEN</Text>
            <Text style={styles.brand}>BloomSpace<Text style={styles.brandDot}>.</Text></Text>
            <Text style={styles.tagline}>Find beauty in every bloom</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            style={styles.avatar}
            onPress={() => setActiveTab('Profile')}
          >
            <Text style={styles.avatarText}>🌼</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search your favourite flowers"
            placeholderTextColor="#A99A9D"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <ImageBackground
          source={{ uri: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1200' }}
          style={styles.heroCard}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroShade}>
            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>WELCOME TO YOUR GARDEN</Text>
            </View>
            <Text style={styles.heroTitle}>Let your world</Text>
            <Text style={styles.heroTitle}>bloom beautifully.</Text>
            <Text style={styles.heroBody}>Discover flowers, learn their stories and grow with care.</Text>
            <TouchableOpacity style={styles.heroButton} onPress={() => setCareGuideVisible(true)}>
              <Text style={styles.heroButtonText}>Explore plant care  →</Text>
            </TouchableOpacity>
          </View>
        </ImageBackground>

        <View style={styles.liveWeatherCard}>
          <View style={styles.weatherCardHeading}>
            <View>
              <Text style={styles.liveWeatherEyebrow}>LIVE WEATHER</Text>
              <Text style={styles.liveWeatherTitle}>Care for your garden today</Text>
            </View>
            <Text style={styles.liveWeatherIcon}>🌦️</Text>
          </View>
          <View style={styles.weatherSearchRow}>
            <TextInput
              value={weatherCity}
              onChangeText={setWeatherCity}
              placeholder="Enter city or town"
              placeholderTextColor="#A99A9D"
              style={styles.weatherCityInput}
              returnKeyType="search"
              onSubmitEditing={loadWeather}
            />
            <TouchableOpacity style={styles.weatherSearchButton} onPress={loadWeather} disabled={weatherLoading}>
              <Text style={styles.weatherSearchButtonText}>{weatherLoading ? '...' : 'Check'}</Text>
            </TouchableOpacity>
          </View>
          {weatherError ? <Text style={styles.weatherError}>{weatherError}</Text> : null}
          {weather ? (
            <View>
              <View style={styles.weatherResultRow}>
                <View style={styles.weatherTemperatureBlock}>
                  <Text style={styles.weatherTemperature}>{Math.round(weather.current.temperature_2m)}°</Text>
                  <Text style={styles.weatherCondition}>{getWeatherDescription(weather.current.weather_code)}</Text>
                  <Text style={styles.weatherLocation}>{weather.city}{weather.country ? ', ' + weather.country : ''}</Text>
                </View>
                <View style={styles.weatherMetrics}>
                  <Text style={styles.weatherMetric}>💧  {Math.round(weather.current.relative_humidity_2m)}% humidity</Text>
                  <Text style={styles.weatherMetric}>🌧️  {weather.current.precipitation} mm rain</Text>
                  <Text style={styles.weatherMetric}>💨  {Math.round(weather.current.wind_speed_10m)} km/h wind</Text>
                </View>
              </View>
              <View style={styles.weatherAdviceBox}>
                <Text style={styles.weatherAdviceIcon}>{getWeatherAdvice(weather.current).icon}</Text>
                <View style={styles.weatherAdviceCopy}>
                  <Text style={styles.weatherAdviceTitle}>{getWeatherAdvice(weather.current).title}</Text>
                  <Text style={styles.weatherAdviceText}>{getWeatherAdvice(weather.current).message}</Text>
                </View>
              </View>
              <Text style={styles.weatherSourceNote}>Current conditions · Open-Meteo</Text>
            </View>
          ) : (
            <Text style={styles.weatherEmptyText}>Check the current weather in your area to get a simple plant-care suggestion.</Text>
          )}
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Explore by nature</Text>
            <Text style={styles.sectionCaption}>A world of flowers awaits</Text>
          </View>
          <Text style={styles.sectionSparkle}>✳</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {categories.map((category) => {
            const selected = selectedCategory === category.name;
            return (
              <TouchableOpacity
                key={category.name}
                onPress={() => setSelectedCategory(category.name)}
                style={[styles.categoryChip, selected && styles.categoryChipSelected]}
              >
                <Text style={[styles.categoryIcon, selected && styles.categoryTextSelected]}>
                  {category.icon}
                </Text>
                <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                  {category.name}
                </Text>
              </TouchableOpacity>
            );
          })}
  
          </>
        ) : activeTab === 'Explore' ? (
          <>
            <View style={styles.screenIntro}>
              <Text style={styles.eyebrow}>DISCOVER SOMETHING LOVELY</Text>
              <Text style={styles.pageTitle}>Explore flowers</Text>
              <Text style={styles.pageSubtitle}>Find the perfect bloom for your space</Text>
            </View>
            <View style={styles.searchBar}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput value={search} onChangeText={setSearch} placeholder="Search flower name..." placeholderTextColor="#A99A9D" style={styles.searchInput} returnKeyType="search" />
              {search.length > 0 ? <TouchableOpacity onPress={() => setSearch('')}><Text style={styles.clearSearch}>✕</Text></TouchableOpacity> : null}
            </View>
            <View style={styles.sectionHeading}>
              <View><Text style={styles.sectionTitle}>Browse by category</Text><Text style={styles.sectionCaption}>Choose your garden style</Text></View>
              <Text style={styles.sectionSparkle}>✳</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
              {categories.map((category) => {
                const selected = selectedCategory === category.name;
                return <TouchableOpacity key={category.name} onPress={() => setSelectedCategory(category.name)} style={[styles.categoryChip, selected && styles.categoryChipSelected]}>
                  <Text style={[styles.categoryIcon, selected && styles.categoryTextSelected]}>{category.icon}</Text>
                  <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>{category.name}</Text>
                </TouchableOpacity>;
              })}
            </ScrollView>
            <View style={styles.catalogueHeading}>
              <Text style={styles.sectionTitle}>Flower collection</Text>
              <Text style={styles.catalogueCount}>{visibleFlowers.length} blooms</Text>
            </View>
            {visibleFlowers.length === 0 ? (
              <View style={styles.emptyState}><Text style={styles.emptyEmoji}>🌱</Text><Text style={styles.emptyTitle}>No flowers found</Text><Text style={styles.emptyText}>Try another name or category.</Text></View>
            ) : (
              <View style={styles.flowerGrid}>
                {visibleFlowers.map((flower) => {
                  const isFavorite = favorites.includes(flower.id);
                  return <TouchableOpacity key={flower.id} activeOpacity={0.9} style={styles.flowerCard} onPress={() => setSelectedFlower(flower)}>
                    <View style={styles.flowerPhotoWrap}><Image source={{ uri: flower.image }} style={styles.flowerPhoto} />
                      <TouchableOpacity style={styles.heartButton} onPress={() => toggleFavorite(flower.id)}><Text style={[styles.heart, isFavorite && styles.heartActive]}>{isFavorite ? '♥' : '♡'}</Text></TouchableOpacity>
                    </View>
                    <Text style={styles.flowerName}>{flower.name}</Text><Text style={styles.flowerSubtitle}>{flower.subtitle}</Text>
                  </TouchableOpacity>;
                })}
              </View>
            )}
            <View style={styles.exploreNote}><Text style={styles.exploreNoteIcon}>🌿</Text><View style={{ flex: 1 }}><Text style={styles.exploreNoteTitle}>A garden for every mood</Text><Text style={styles.exploreNoteText}>Tap any flower to learn its scientific name and care needs.</Text></View></View>
          </>
        ) : activeTab === 'Favorites' ? (
          <>
            <View style={styles.screenIntro}>
              <Text style={styles.eyebrow}>YOUR PERSONAL COLLECTION</Text>
              <Text style={styles.pageTitle}>Favourite blooms</Text>
              <Text style={styles.pageSubtitle}>All the flowers you have saved in one place</Text>
            </View>
            <View style={styles.favoriteSummary}><Text style={styles.favoriteSummaryIcon}>♡</Text><View style={{ flex: 1 }}><Text style={styles.favoriteSummaryTitle}>{favorites.length} saved flowers</Text><Text style={styles.favoriteSummaryText}>Your little collection of favourites</Text></View><Text style={styles.favoriteSummaryFlower}>🌷</Text></View>
            {visibleFlowers.length === 0 ? (
              <View style={styles.favoriteEmpty}><Text style={styles.favoriteEmptyIcon}>💗</Text><Text style={styles.emptyTitle}>Your garden is waiting</Text><Text style={styles.emptyText}>Tap the heart on a flower to save it here.</Text><TouchableOpacity style={styles.primaryAction} onPress={() => setActiveTab('Explore')}><Text style={styles.primaryActionText}>Explore flowers  →</Text></TouchableOpacity></View>
            ) : (
              <View style={styles.flowerGrid}>
                {visibleFlowers.map((flower) => <TouchableOpacity key={flower.id} activeOpacity={0.9} style={styles.flowerCard} onPress={() => setSelectedFlower(flower)}>
                  <View style={styles.flowerPhotoWrap}><Image source={{ uri: flower.image }} style={styles.flowerPhoto} /><TouchableOpacity style={styles.heartButton} onPress={() => toggleFavorite(flower.id)}><Text style={[styles.heart, styles.heartActive]}>♥</Text></TouchableOpacity></View>
                  <Text style={styles.flowerName}>{flower.name}</Text><Text style={styles.flowerSubtitle}>{flower.subtitle}</Text>
                </TouchableOpacity>)}
              </View>
            )}
          </>
        ) : activeTab === 'Camera' ? (
          <>
            <View style={styles.screenIntro}>
              <Text style={styles.eyebrow}>FLOWER IDENTIFICATION</Text>
              <Text style={styles.pageTitle}>Meet a new bloom</Text>
              <Text style={styles.pageSubtitle}>Take a photo or choose one from your gallery</Text>
            </View>
            <View style={styles.cameraHero}>
              <Text style={styles.cameraHeroFlower}>🌺</Text>
              <Text style={styles.cameraHeroTitle}>What flower is this?</Text>
              <Text style={styles.cameraHeroText}>Upload a clear photo of a flower. BloomSpace will help you explore its name and care information.</Text>
              <TouchableOpacity style={styles.cameraMainButton} onPress={openIdentify}><Text style={styles.cameraMainButtonText}>＋  Choose a flower photo</Text></TouchableOpacity>
            </View>
            {selectedImage ? <View style={styles.uploadedPhotoCard}><Image source={{ uri: selectedImage }} style={styles.uploadedPhoto} /><View style={styles.uploadedPhotoFooter}><Text style={styles.uploadedPhotoTitle}>Your selected photo</Text><TouchableOpacity onPress={openIdentify}><Text style={styles.changePhotoText}>Change photo</Text></TouchableOpacity></View></View> : null}
            {selectedImage ? (
              <>
                <TouchableOpacity style={styles.identifySubmitButton} onPress={identifyFlower} disabled={identifyLoading}>
                  <Text style={styles.identifySubmitButtonText}>{identifyLoading ? 'Identifying...' : '✿  Identify this flower'}</Text>
                </TouchableOpacity>
                {renderIdentificationResult()}
              </>
            ) : null}
            <View style={styles.cameraSteps}>
              <Text style={styles.sectionTitle}>For the best result</Text>
              <View style={styles.cameraStep}><Text style={styles.cameraStepNumber}>01</Text><Text style={styles.cameraStepText}>Capture the flower clearly, preferably in natural light.</Text></View>
              <View style={styles.cameraStep}><Text style={styles.cameraStepNumber}>02</Text><Text style={styles.cameraStepText}>Keep the flower in focus and avoid covering the petals.</Text></View>
              <View style={styles.cameraStep}><Text style={styles.cameraStepNumber}>03</Text><Text style={styles.cameraStepText}>Use one flower in the photo when possible.</Text></View>
            </View>
            <View style={styles.identificationNotice}><Text style={styles.identificationNoticeIcon}>✨</Text><Text style={styles.identificationNoticeText}>AI identification is ready to use once the backend URL and private Pl@ntNet API key are configured.</Text></View>
          </>
        ) : (
          <>
            <View style={styles.screenIntro}>
              <Text style={styles.eyebrow}>A SPACE THAT GROWS WITH YOU</Text>
              <Text style={styles.pageTitle}>My garden</Text>
              <Text style={styles.pageSubtitle}>Your BloomSpace profile and shortcuts</Text>
            </View>
            {authUser ? (
              <View style={styles.authSignedInCard}>
                <View style={styles.authEntryIcon}><Text style={styles.authEntryEmoji}>🌸</Text></View>
                <View style={styles.authEntryCopy}><Text style={styles.authEntryTitle}>{authUser.fullName}</Text><Text style={styles.authEntrySubtitle}>{authUser.email}</Text></View>
                <Text style={styles.authSignedInBadge}>SIGNED IN</Text>
              </View>
            ) : (
              <TouchableOpacity style={styles.authEntryCard} onPress={() => openAuth('login')}>
                <View style={styles.authEntryIcon}><Text style={styles.authEntryEmoji}>👤</Text></View>
                <View style={styles.authEntryCopy}><Text style={styles.authEntryTitle}>Sign in to BloomSpace</Text><Text style={styles.authEntrySubtitle}>Create an account to personalise your garden</Text></View>
                <Text style={styles.choiceArrow}>›</Text>
              </TouchableOpacity>
            )}
            <View style={styles.profileHeroCard}>
              <View style={styles.profileAvatarLarge}><Text style={styles.profileAvatarEmoji}>🌼</Text></View>
              <Text style={styles.profileHeroTitle}>{authUser ? 'Hello, ' + authUser.fullName.split(' ')[0] + '!' : 'Hello, flower lover!'}</Text>
              <Text style={styles.profileHeroSubtitle}>{authUser ? 'Your BloomSpace garden is growing beautifully' : 'Welcome to your little BloomSpace'}</Text>
              <View style={styles.profileStatsRow}>
                <View style={styles.profileStat}><Text style={styles.profileStatNumber}>{flowers.length}</Text><Text style={styles.profileStatLabel}>FLOWERS</Text></View>
                <View style={styles.profileStatDivider} />
                <View style={styles.profileStat}><Text style={styles.profileStatNumber}>{favorites.length}</Text><Text style={styles.profileStatLabel}>FAVOURITES</Text></View>
              </View>
            </View>
            <View style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>Recent discoveries</Text>
                  <Text style={styles.historySubtitle}>Your latest AI flower identifications</Text>
                </View>
                <Text style={styles.historyCount}>{identificationHistory.length}/20</Text>
              </View>
              {identificationHistory.length ? identificationHistory.slice(0, 3).map((entry) => (
                <View key={entry.id} style={styles.historyRow}>
                  <Image source={{ uri: entry.image }} style={styles.historyThumb} />
                  <View style={styles.historyCopy}>
                    <Text style={styles.historyName}>{entry.commonName}</Text>
                    <Text style={styles.historyScientific}>{entry.scientificName}</Text>
                    <Text style={styles.historyConfidence}>{Math.round((entry.score || 0) * 100)}% match</Text>
                  </View>
                </View>
              )) : (
                <Text style={styles.historyEmpty}>Your identified flowers will appear here after your first successful AI scan.</Text>
              )}
              {identificationHistory.length ? (
                <TouchableOpacity style={styles.clearHistoryButton} onPress={() => Alert.alert('Clear history?', 'This will remove your saved flower identification history from this device.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: () => setIdentificationHistory([]) }])}>
                  <Text style={styles.clearHistoryText}>Clear history</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.remindersCard}>
              <View style={styles.remindersHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>Care reminders</Text>
                  <Text style={styles.historySubtitle}>Gentle reminders for your flowers</Text>
                </View>
                <TouchableOpacity style={styles.reminderAddSmall} onPress={() => openReminderModal()}>
                  <Text style={styles.reminderAddSmallText}>＋ Add</Text>
                </TouchableOpacity>
              </View>
              {careReminders.length ? careReminders.slice(0, 4).map((reminder) => (
                <View key={reminder.id} style={styles.reminderListRow}>
                  <View style={styles.reminderListIcon}><Text style={styles.reminderListEmoji}>{reminder.task === 'Watering' ? '💧' : reminder.task === 'Fertilising' ? '🌱' : '✂️'}</Text></View>
                  <View style={styles.reminderListCopy}>
                    <Text style={styles.reminderListTitle}>{reminder.task} · {reminder.flowerName}</Text>
                    <Text style={styles.reminderListSubtitle}>{reminder.frequency} · {reminder.time === '08:00' ? '8:00 AM' : '5:00 PM'}</Text>
                  </View>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Delete reminder" onPress={() => removeCareReminder(reminder)} style={styles.reminderDeleteButton}>
                    <Text style={styles.reminderDeleteText}>×</Text>
                  </TouchableOpacity>
                </View>
              )) : (
                <Text style={styles.reminderEmptyText}>No reminders yet. Add one to build a little care routine for your flowers.</Text>
              )}
              {careReminders.length > 4 ? <Text style={styles.reminderMoreText}>+ {careReminders.length - 4} more reminders saved</Text> : null}
            </View>
            <Text style={styles.sectionTitle}>Your garden tools</Text>
            <TouchableOpacity style={styles.profileAction} onPress={() => setActiveTab('Favorites')}><Text style={styles.profileActionIcon}>♡</Text><View style={styles.profileActionCopy}><Text style={styles.profileActionTitle}>My favourite flowers</Text><Text style={styles.profileActionSubtitle}>View your saved blooms</Text></View><Text style={styles.choiceArrow}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.profileAction} onPress={openIdentify}><Text style={styles.profileActionIcon}>📷</Text><View style={styles.profileActionCopy}><Text style={styles.profileActionTitle}>Identify a flower</Text><Text style={styles.profileActionSubtitle}>Upload a flower photo</Text></View><Text style={styles.choiceArrow}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.profileAction} onPress={() => setCareGuideVisible(true)}><Text style={styles.profileActionIcon}>🌿</Text><View style={styles.profileActionCopy}><Text style={styles.profileActionTitle}>Plant care guide</Text><Text style={styles.profileActionSubtitle}>Helpful tips for your plants</Text></View><Text style={styles.choiceArrow}>›</Text></TouchableOpacity>
            <View style={styles.settingsCard}><Text style={styles.settingsTitle}>App preferences</Text><View style={styles.settingsRow}><Text style={styles.settingsIcon}>☀️</Text><View style={{ flex: 1 }}><Text style={styles.profileActionTitle}>Appearance</Text><Text style={styles.profileActionSubtitle}>Light theme</Text></View><Text style={styles.settingsValue}>DEFAULT</Text></View><View style={styles.settingsRow}><Text style={styles.settingsIcon}>🌐</Text><View style={{ flex: 1 }}><Text style={styles.profileActionTitle}>Language</Text><Text style={styles.profileActionSubtitle}>English</Text></View><Text style={styles.settingsValue}>EN</Text></View></View>
            <Text style={styles.profileFooter}>BLOOMSPACE  •  GROW SOMETHING BEAUTIFUL ✿</Text>
          </>
        )}
      </ScrollView>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>
              {activeTab === 'Favorites' ? 'Your favourites' : 'Flowers to fall for'}
            </Text>
            <Text style={styles.sectionCaption}>Handpicked floral inspiration</Text>
          </View>
          <TouchableOpacity onPress={() => setSelectedCategory('All')}>
            <Text style={styles.seeAll}>View all ↗</Text>
          </TouchableOpacity>
        </View>

        {visibleFlowers.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={styles.emptyTitle}>No blooms found</Text>
            <Text style={styles.emptyText}>Try another search or category.</Text>
          </View>
        ) : (
          <View style={styles.flowerGrid}>
            {visibleFlowers.map((flower) => {
              const isFavorite = favorites.includes(flower.id);
              return (
                <TouchableOpacity
                  key={flower.id}
                  activeOpacity={0.9}
                  style={styles.flowerCard}
                  onPress={() => setSelectedFlower(flower)}
                >
                  <View style={styles.flowerPhotoWrap}>
                    <Image source={{ uri: flower.image }} style={styles.flowerPhoto} />
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                      style={styles.heartButton}
                      onPress={() => toggleFavorite(flower.id)}
                    >
                      <Text style={[styles.heart, isFavorite && styles.heartActive]}>
                        {isFavorite ? '♥' : '♡'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.flowerName}>{flower.name}</Text>
                  <Text style={styles.flowerSubtitle}>{flower.subtitle}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.identifyCard}>
          <View style={styles.identifyCopy}>
            <Text style={styles.identifyEyebrow}>CURIOUS ABOUT A BLOOM?</Text>
            <Text style={styles.identifyTitle}>Let’s get to know it.</Text>
            <Text style={styles.identifyBody}>
              Take or upload a flower photo and discover its story.
            </Text>
            <TouchableOpacity
              style={styles.identifyButton}
              onPress={openIdentify}
            >
              <Text style={styles.identifyButtonText}>📷  Identify a flower</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.identifyArt}>🌸</Text>
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipIconCircle}>
            <Text style={styles.tipIcon}>🌿</Text>
          </View>
          <View style={styles.tipCopy}>
            <Text style={styles.tipEyebrow}>A GENTLE REMINDER</Text>
            <Text style={styles.tipTitle}>Every plant is different</Text>
            <Text style={styles.tipBody}>
              Before watering, touch the top soil. If it is still damp, wait a little longer.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>GROW SOMETHING BEAUTIFUL TODAY  ✿</Text>
      </ScrollView>

      <Modal
        visible={selectedFlower !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedFlower(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.detailSheet}>
            <View style={styles.detailHandle} />
            {selectedFlower && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Image source={{ uri: selectedFlower.image }} style={styles.detailImage} />
                <View style={styles.detailCategoryPill}>
                  <Text style={styles.detailCategoryText}>{selectedFlower.category.toUpperCase()} FLOWER</Text>
                </View>
                <View style={styles.detailTitleRow}>
                  <View style={styles.detailTitleCopy}>
                    <Text style={styles.detailName}>{selectedFlower.name}</Text>
                    <Text style={styles.detailScientific}>{selectedFlower.scientificName}</Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={favorites.includes(selectedFlower.id) ? 'Remove from favorites' : 'Add to favorites'}
                    style={styles.detailHeart}
                    onPress={() => toggleFavorite(selectedFlower.id)}
                  >
                    <Text style={styles.detailHeartText}>
                      {favorites.includes(selectedFlower.id) ? '♥' : '♡'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.detailDescription}>{selectedFlower.description}</Text>
                <View style={styles.detailQuickFacts}>
                  <View style={styles.detailFactCard}>
                    <Text style={styles.detailFactIcon}>☀️</Text>
                    <Text style={styles.detailFactLabel}>LIGHT</Text>
                    <Text style={styles.detailFactValue}>{selectedFlower.sunlight.toLowerCase().includes('indirect') ? 'Indirect' : 'Sunlight'}</Text>
                  </View>
                  <View style={styles.detailFactCard}>
                    <Text style={styles.detailFactIcon}>💧</Text>
                    <Text style={styles.detailFactLabel}>WATER</Text>
                    <Text style={styles.detailFactValue}>As needed</Text>
                  </View>
                  <View style={styles.detailFactCard}>
                    <Text style={styles.detailFactIcon}>🌿</Text>
                    <Text style={styles.detailFactLabel}>TYPE</Text>
                    <Text style={styles.detailFactValue}>{selectedFlower.category}</Text>
                  </View>
                </View>
                <Text style={styles.detailSectionTitle}>Care guide</Text>
                <View style={styles.careRow}>
                  <Text style={styles.careIcon}>☀️</Text>
                  <View style={styles.careCopy}>
                    <Text style={styles.careLabel}>SUNLIGHT</Text>
                    <Text style={styles.careText}>{selectedFlower.sunlight}</Text>
                  </View>
                </View>
                <View style={styles.careRow}>
                  <Text style={styles.careIcon}>💧</Text>
                  <View style={styles.careCopy}>
                    <Text style={styles.careLabel}>WATERING</Text>
                    <Text style={styles.careText}>{selectedFlower.watering}</Text>
                  </View>
                </View>
                <View style={styles.careRow}>
                  <Text style={styles.careIcon}>🌱</Text>
                  <View style={styles.careCopy}>
                    <Text style={styles.careLabel}>CARE TIP</Text>
                    <Text style={styles.careText}>{selectedFlower.care}</Text>
                  </View>
                </View>
                <View style={styles.detailNoteCard}>
                  <Text style={styles.detailNoteIcon}>🪴</Text>
                  <View style={styles.detailNoteCopy}>
                    <Text style={styles.detailNoteTitle}>A little reminder</Text>
                    <Text style={styles.detailNoteText}>Care needs can change with the pot size, soil, season and local weather. Check the soil before watering.</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.reminderPrimaryButton}
                  onPress={() => openReminderModal(selectedFlower)}
                >
                  <Text style={styles.reminderPrimaryButtonText}>＋  Set care reminder</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.closeDetailButton}
                  onPress={() => setSelectedFlower(null)}
                >
                  <Text style={styles.closeDetailText}>Back to BloomSpace</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>


      <Modal
        visible={identifyModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIdentifyModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.identifySheet}>
            <View style={styles.detailHandle} />
            <View style={styles.identifyModalHeader}>
              <View style={styles.identifyModalTitleCopy}>
                <Text style={styles.identifyModalTitle}>Identify a flower</Text>
                <Text style={styles.identifyModalSubtitle}>Choose a photo to get started</Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setIdentifyModalVisible(false)}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedImage ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: selectedImage }} style={styles.selectedPreview} />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => setSelectedImage(null)}
                >
                  <Text style={styles.removePhotoText}>Remove photo  ✕</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.uploadPlaceholder}>
                <Text style={styles.uploadPlaceholderIcon}>🌺</Text>
                <Text style={styles.uploadPlaceholderTitle}>Your flower photo goes here</Text>
                <Text style={styles.uploadPlaceholderText}>Take a new photo or choose one from your gallery</Text>
              </View>
            )}

            <TouchableOpacity style={styles.cameraChoiceButton} onPress={() => chooseImage('camera')}>
              <Text style={styles.cameraChoiceIcon}>📷</Text>
              <View style={styles.choiceTextWrap}>
                <Text style={styles.choiceTitle}>Take a photo</Text>
                <Text style={styles.choiceSubtitle}>Use your device camera</Text>
              </View>
              <Text style={styles.choiceArrow}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.galleryChoiceButton} onPress={() => chooseImage('gallery')}>
              <Text style={styles.cameraChoiceIcon}>🖼️</Text>
              <View style={styles.choiceTextWrap}>
                <Text style={styles.choiceTitle}>Choose from gallery</Text>
                <Text style={styles.choiceSubtitle}>Upload an existing flower photo</Text>
              </View>
              <Text style={styles.choiceArrow}>›</Text>
            </TouchableOpacity>
            {selectedImage ? (
              <>
                <TouchableOpacity style={styles.identifySubmitButton} onPress={identifyFlower} disabled={identifyLoading}>
                  <Text style={styles.identifySubmitButtonText}>{identifyLoading ? 'Identifying...' : '✿  Identify this flower'}</Text>
                </TouchableOpacity>
                {renderIdentificationResult()}
              </>
            ) : null}

            {selectedImage ? (
              <View style={styles.comingSoonNote}>
                <Text style={styles.comingSoonIcon}>✨</Text>
                <Text style={styles.comingSoonText}>Photo selected! Tap “Identify this flower” to get AI suggestions after the backend is configured.</Text>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>


      <Modal
        visible={reminderModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setReminderModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.reminderSheet}>
            <View style={styles.detailHandle} />
            <View style={styles.identifyModalHeader}>
              <View style={styles.identifyModalTitleCopy}>
                <Text style={styles.identifyModalTitle}>Care reminders</Text>
                <Text style={styles.identifyModalSubtitle}>A little routine for a happy garden 🌿</Text>
              </View>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => setReminderModalVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.reminderFieldLabel}>CHOOSE A FLOWER</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reminderChoiceList}>
              {flowers.map((flower) => (
                <TouchableOpacity key={flower.id} onPress={() => setReminderFlowerId(flower.id)} style={[styles.reminderChoiceChip, reminderFlowerId === flower.id && styles.reminderChoiceChipSelected]}>
                  <Text style={[styles.reminderChoiceText, reminderFlowerId === flower.id && styles.reminderChoiceTextSelected]}>{flower.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.reminderFieldLabel}>WHAT SHOULD BLOOMSPACE REMIND YOU?</Text>
            <View style={styles.reminderOptionRow}>
              {['Watering', 'Fertilising', 'Pruning'].map((task) => (
                <TouchableOpacity key={task} onPress={() => setReminderTask(task)} style={[styles.reminderOption, reminderTask === task && styles.reminderOptionSelected]}>
                  <Text style={[styles.reminderOptionText, reminderTask === task && styles.reminderOptionTextSelected]}>{task}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.reminderFieldLabel}>REPEAT</Text>
            <View style={styles.reminderOptionRow}>
              {['Daily', 'Weekly'].map((frequency) => (
                <TouchableOpacity key={frequency} onPress={() => setReminderFrequency(frequency)} style={[styles.reminderOption, reminderFrequency === frequency && styles.reminderOptionSelected]}>
                  <Text style={[styles.reminderOptionText, reminderFrequency === frequency && styles.reminderOptionTextSelected]}>{frequency}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.reminderFieldLabel}>REMINDER TIME</Text>
            <View style={styles.reminderOptionRow}>
              {[{ label: '8:00 AM', value: '08:00' }, { label: '5:00 PM', value: '17:00' }].map((time) => (
                <TouchableOpacity key={time.value} onPress={() => setReminderTime(time.value)} style={[styles.reminderOption, reminderTime === time.value && styles.reminderOptionSelected]}>
                  <Text style={[styles.reminderOptionText, reminderTime === time.value && styles.reminderOptionTextSelected]}>{time.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.reminderHelpText}>You can remove a reminder any time from My garden. Watering needs can change with rain and soil moisture, so always check your plant first.</Text>
            <TouchableOpacity style={styles.reminderPrimaryButton} onPress={addCareReminder}>
              <Text style={styles.reminderPrimaryButtonText}>Save my reminder  ✿</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>


      <Modal
        visible={careGuideVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCareGuideVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.careGuideSheet}>
            <View style={styles.detailHandle} />
            <View style={styles.identifyModalHeader}>
              <View style={styles.identifyModalTitleCopy}>
                <Text style={styles.identifyModalTitle}>A little plant care</Text>
                <Text style={styles.identifyModalSubtitle}>Small habits for a happier garden 🌿</Text>
              </View>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => setCareGuideVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.guideTipCard}>
              <Text style={styles.guideTipIcon}>💧</Text>
              <View style={styles.guideTipCopy}>
                <Text style={styles.guideTipTitle}>Water with care</Text>
                <Text style={styles.guideTipText}>Check the top layer of soil before watering. Different plants need different watering routines.</Text>
              </View>
            </View>
            <View style={styles.guideTipCard}>
              <Text style={styles.guideTipIcon}>☀️</Text>
              <View style={styles.guideTipCopy}>
                <Text style={styles.guideTipTitle}>Find the right light</Text>
                <Text style={styles.guideTipText}>Place sun-loving flowers in bright spots. Keep plants that prefer indirect light away from harsh midday sun.</Text>
              </View>
            </View>
            <View style={styles.guideTipCard}>
              <Text style={styles.guideTipIcon}>🪴</Text>
              <View style={styles.guideTipCopy}>
                <Text style={styles.guideTipTitle}>Choose good drainage</Text>
                <Text style={styles.guideTipText}>Use pots with drainage holes and a suitable potting mix to help prevent waterlogged roots.</Text>
              </View>
            </View>
            <View style={styles.guideTipCard}>
              <Text style={styles.guideTipIcon}>✂️</Text>
              <View style={styles.guideTipCopy}>
                <Text style={styles.guideTipTitle}>Keep plants tidy</Text>
                <Text style={styles.guideTipText}>Remove faded flowers and damaged leaves with clean tools, and check regularly for pests.</Text>
              </View>
            </View>
            <Text style={styles.guideDisclaimer}>Care needs can vary by flower variety, pot, soil and local conditions.</Text>
          </View>
        </View>
      </Modal>


      <Modal
        visible={profileVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setProfileVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.profileSheet}>
            <View style={styles.detailHandle} />
            <View style={styles.profileTopRow}>
              <View style={styles.profileAvatarLarge}><Text style={styles.profileAvatarEmoji}>🌼</Text></View>
              <View style={styles.profileHeadingCopy}>
                <Text style={styles.profileWelcome}>WELCOME TO BLOOMSPACE</Text>
                <Text style={styles.profileTitle}>Your garden space</Text>
                <Text style={styles.profileSubtitle}>A little place to grow and discover</Text>
              </View>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => setProfileVisible(false)}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.profileStatsRow}>
              <View style={styles.profileStat}>
                <Text style={styles.profileStatNumber}>{flowers.length}</Text>
                <Text style={styles.profileStatLabel}>FLOWERS</Text>
              </View>
              <View style={styles.profileStatDivider} />
              <View style={styles.profileStat}>
                <Text style={styles.profileStatNumber}>{favorites.length}</Text>
                <Text style={styles.profileStatLabel}>FAVOURITES</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.profileAction} onPress={() => { setProfileVisible(false); setActiveTab('Favorites'); }}>
              <Text style={styles.profileActionIcon}>♡</Text>
              <View style={styles.profileActionCopy}>
                <Text style={styles.profileActionTitle}>My favourite flowers</Text>
                <Text style={styles.profileActionSubtitle}>See the blooms you have saved</Text>
              </View>
              <Text style={styles.choiceArrow}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileAction} onPress={() => { setProfileVisible(false); openReminderModal(); }}>
              <Text style={styles.profileActionIcon}>⏰</Text>
              <View style={styles.profileActionCopy}>
                <Text style={styles.profileActionTitle}>Care reminders</Text>
                <Text style={styles.profileActionSubtitle}>Set a watering or care schedule</Text>
              </View>
              <Text style={styles.choiceArrow}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileAction} onPress={() => { setProfileVisible(false); setCareGuideVisible(true); }}>
              <Text style={styles.profileActionIcon}>🌿</Text>
              <View style={styles.profileActionCopy}>
                <Text style={styles.profileActionTitle}>Plant care guide</Text>
                <Text style={styles.profileActionSubtitle}>Helpful tips for your garden</Text>
              </View>
              <Text style={styles.choiceArrow}>›</Text>
            </TouchableOpacity>
            {authUser ? (
              <TouchableOpacity style={styles.profileAction} onPress={signOut}>
                <Text style={styles.profileActionIcon}>↪</Text>
                <View style={styles.profileActionCopy}><Text style={styles.profileActionTitle}>Sign out</Text><Text style={styles.profileActionSubtitle}>Sign out of your BloomSpace account</Text></View>
                <Text style={styles.choiceArrow}>›</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.profileAction} onPress={() => { setProfileVisible(false); openAuth('login'); }}>
                <Text style={styles.profileActionIcon}>👤</Text>
                <View style={styles.profileActionCopy}><Text style={styles.profileActionTitle}>Sign in / Create account</Text><Text style={styles.profileActionSubtitle}>Personalise your BloomSpace experience</Text></View>
                <Text style={styles.choiceArrow}>›</Text>
              </TouchableOpacity>
            )}
            <Text style={styles.profileFooter}>GROW SOMETHING BEAUTIFUL TODAY ✿</Text>
          </View>
        </View>
      </Modal>

      <Modal visible={authVisible} animationType="slide" transparent onRequestClose={() => setAuthVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.authSheet}>
            <View style={styles.detailHandle} />
            <View style={styles.authTopRow}>
              <View style={styles.authLogo}><Text style={styles.authLogoText}>✿</Text></View>
              <TouchableOpacity style={styles.modalCloseButton} onPress={() => setAuthVisible(false)}><Text style={styles.modalCloseText}>✕</Text></TouchableOpacity>
            </View>
            <Text style={styles.authEyebrow}>WELCOME TO YOUR LITTLE GARDEN</Text>
            <Text style={styles.authTitle}>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</Text>
            <Text style={styles.authSubtitle}>{authMode === 'login' ? 'Sign in and continue growing with BloomSpace.' : 'Join BloomSpace and keep your favourite blooms close.'}</Text>
            <View style={styles.authModeSwitch}>
              <TouchableOpacity style={[styles.authModeButton, authMode === 'login' && styles.authModeButtonActive]} onPress={() => { setAuthMode('login'); setAuthError(''); }}><Text style={[styles.authModeText, authMode === 'login' && styles.authModeTextActive]}>Log in</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.authModeButton, authMode === 'signup' && styles.authModeButtonActive]} onPress={() => { setAuthMode('signup'); setAuthError(''); }}><Text style={[styles.authModeText, authMode === 'signup' && styles.authModeTextActive]}>Sign up</Text></TouchableOpacity>
            </View>
            {authMode === 'signup' ? <><Text style={styles.authFieldLabel}>YOUR NAME</Text><TextInput value={authName} onChangeText={setAuthName} placeholder="Enter your name" placeholderTextColor="#B6A7A9" style={styles.authInput} autoCapitalize="words" /></> : null}
            <Text style={styles.authFieldLabel}>EMAIL ADDRESS</Text>
            <TextInput value={authEmail} onChangeText={setAuthEmail} placeholder="you@example.com" placeholderTextColor="#B6A7A9" style={styles.authInput} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
            <Text style={styles.authFieldLabel}>PASSWORD</Text>
            <View style={styles.authPasswordWrap}><TextInput value={authPassword} onChangeText={setAuthPassword} placeholder="At least 8 characters" placeholderTextColor="#B6A7A9" style={styles.authPasswordInput} secureTextEntry={!authPasswordVisible} autoCapitalize="none" /><TouchableOpacity onPress={() => setAuthPasswordVisible((value) => !value)}><Text style={styles.authShowPassword}>{authPasswordVisible ? 'HIDE' : 'SHOW'}</Text></TouchableOpacity></View>
            {authError ? <View style={styles.authErrorBox}><Text style={styles.authErrorText}>{authError}</Text></View> : null}
            <TouchableOpacity style={[styles.authSubmitButton, authLoading && styles.authSubmitButtonDisabled]} onPress={submitAuthForm} disabled={authLoading}><Text style={styles.authSubmitText}>{authLoading ? 'Please wait...' : authMode === 'login' ? 'Log in to BloomSpace' : 'Create my account'}  →</Text></TouchableOpacity>
            <Text style={styles.authSwitchPrompt}>{authMode === 'login' ? 'New to BloomSpace?' : 'Already have an account?'} <Text style={styles.authSwitchLink} onPress={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError(''); }}>{authMode === 'login' ? 'Create an account' : 'Log in'}</Text></Text>
            <Text style={styles.authFootnote}>Connect the backend URL and PostgreSQL database to start using your BloomSpace account.</Text>
          </View>
        </View>
      </Modal>

      <View style={styles.bottomBar}>
        {[
          { name: 'Home', icon: '⌂' },
          { name: 'Explore', icon: '✿' },
          { name: 'Camera', icon: '▣' },
          { name: 'Favorites', icon: '♡' },
          { name: 'Profile', icon: '○' },
        ].map((item) => {
          const selected = activeTab === item.name;
          return (
            <TouchableOpacity
              key={item.name}
              style={styles.navItem}
              onPress={() => selectTab(item.name)}
            >
              <Text style={[styles.navIcon, selected && styles.navIconSelected]}>
                {item.icon}
              </Text>
              <Text style={[styles.navLabel, selected && styles.navLabelSelected]}>
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFF9F5' },
  authSignedInCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8EEE2', borderRadius: 17, padding: 14, marginBottom: 18 },
  authSignedInBadge: { color: '#536B4D', fontSize: 7, fontWeight: '800', letterSpacing: 0.7 },
  authEntryCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F4E5E9', borderRadius: 17, padding: 14, marginBottom: 18 },
  authEntryIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  authEntryEmoji: { fontSize: 22 },
  authEntryCopy: { flex: 1 },
  authEntryTitle: { color: '#654451', fontSize: 11, fontWeight: '800' },
  authEntrySubtitle: { color: '#927780', fontSize: 9, lineHeight: 14, marginTop: 4 },
  authSheet: { backgroundColor: '#FFF9F5', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 30 },
  authTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 17 },
  authLogo: { width: 49, height: 49, borderRadius: 17, backgroundColor: '#F4E5E9', alignItems: 'center', justifyContent: 'center' },
  authLogoText: { color: '#A96F83', fontSize: 29 },
  authEyebrow: { color: '#A96F83', fontSize: 8, letterSpacing: 1.5, fontWeight: '800' },
  authTitle: { color: '#563B45', fontSize: 25, fontWeight: '800', marginTop: 7 },
  authSubtitle: { color: '#A18D91', fontSize: 10, lineHeight: 16, marginTop: 6, marginBottom: 17 },
  authModeSwitch: { flexDirection: 'row', backgroundColor: '#F4EFEB', borderRadius: 12, padding: 4, marginBottom: 13 },
  authModeButton: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 9 },
  authModeButtonActive: { backgroundColor: '#FFFFFF' },
  authModeText: { color: '#A18D91', fontSize: 10, fontWeight: '700' },
  authModeTextActive: { color: '#A96F83' },
  authFieldLabel: { color: '#A96F83', fontSize: 8, fontWeight: '800', letterSpacing: 1.1, marginTop: 12, marginBottom: 7 },
  authInput: { height: 47, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0E7E3', borderRadius: 12, paddingHorizontal: 13, color: '#563B45', fontSize: 11 },
  authPasswordWrap: { height: 47, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0E7E3', borderRadius: 12, paddingHorizontal: 13 },
  authPasswordInput: { flex: 1, color: '#563B45', fontSize: 11, height: '100%' },
  authShowPassword: { color: '#A96F83', fontSize: 8, fontWeight: '800', letterSpacing: 0.8, padding: 6 },
  authErrorBox: { backgroundColor: '#FBEDEF', borderRadius: 10, padding: 10, marginTop: 12 },
  authErrorText: { color: '#A64F63', fontSize: 9, lineHeight: 14 },
  authSubmitButton: { backgroundColor: '#A96F83', borderRadius: 13, alignItems: 'center', paddingVertical: 15, marginTop: 18 },
  authSubmitButtonDisabled: { opacity: 0.6 },
  authSubmitText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  authSwitchPrompt: { color: '#A18D91', fontSize: 9, textAlign: 'center', marginTop: 16 },
  authSwitchLink: { color: '#A96F83', fontWeight: '800' },
  authFootnote: { color: '#B6A7A9', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 16 },
  scrollContent: { paddingHorizontal: 21, paddingTop: 54, paddingBottom: 28 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 23 },
  eyebrow: { color: '#A77B88', fontSize: 9, letterSpacing: 2.2, fontWeight: '700' },
  brand: { color: '#563B45', fontSize: 32, fontWeight: '800', letterSpacing: -1.2, marginTop: 5 },
  brandDot: { color: '#C47B91' },
  tagline: { color: '#9A858B', fontSize: 12, marginTop: 2 },
  avatar: { width: 49, height: 49, borderRadius: 18, backgroundColor: '#F5E9E5', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 25 },
  searchBar: { height: 49, backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#F0E7E3', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 23 },
  searchIcon: { fontSize: 25, color: '#A77B88', marginRight: 8 },
  searchInput: { flex: 1, color: '#563B45', fontSize: 12 },
  clearSearch: { color: '#A77B88', fontSize: 16, padding: 5 },
  heroCard: { minHeight: 225, borderRadius: 23, overflow: 'hidden', marginBottom: 25, backgroundColor: '#A5B39A' },
  heroImage: { borderRadius: 23 },
  heroShade: { flex: 1, minHeight: 225, backgroundColor: 'rgba(35, 48, 34, 0.38)', padding: 20, justifyContent: 'center' },
  heroPill: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 13 },
  heroPillText: { color: '#FFFFFF', fontSize: 8, letterSpacing: 1.3, fontWeight: '800' },
  heroTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', lineHeight: 30, letterSpacing: -0.5 },
  heroBody: { color: '#F7F5EF', fontSize: 11, lineHeight: 17, marginTop: 8, maxWidth: 245 },
  heroButton: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 11, paddingHorizontal: 14, paddingVertical: 10, marginTop: 14 },
  heroButtonText: { color: '#5B7654', fontSize: 10, fontWeight: '800' },
  weatherContent: { flex: 1, zIndex: 2, paddingRight: 2 },
  weatherPill: { alignSelf: 'flex-start', backgroundColor: '#D5E1CF', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, marginBottom: 12 },
  weatherPillText: { color: '#62775C', fontSize: 8, letterSpacing: 1.2, fontWeight: '800' },
  weatherTitle: { color: '#465A43', fontSize: 19, fontWeight: '800', lineHeight: 23 },
  weatherBody: { color: '#71816B', fontSize: 10, lineHeight: 16, marginTop: 8, maxWidth: 220 },
  weatherButton: { backgroundColor: '#536B4D', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, alignSelf: 'flex-start', marginTop: 12 },
  weatherButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  weatherFlower: { fontSize: 72, alignSelf: 'center', marginLeft: -7, zIndex: 1 },
  weatherDecorOne: { position: 'absolute', width: 145, height: 145, borderRadius: 73, backgroundColor: '#DCE7D5', right: -45, top: -55 },
  weatherDecorTwo: { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: '#F1F3E9', right: 20, bottom: -63 },
  liveWeatherCard: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EDE7E1', padding: 16, marginBottom: 27 },
  weatherCardHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
  liveWeatherEyebrow: { color: '#78906D', fontSize: 8, letterSpacing: 1.5, fontWeight: '800' },
  liveWeatherTitle: { color: '#563B45', fontSize: 15, fontWeight: '800', marginTop: 4 },
  liveWeatherIcon: { fontSize: 28 },
  weatherSearchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  weatherCityInput: { flex: 1, height: 42, borderRadius: 11, backgroundColor: '#F8F5F0', paddingHorizontal: 12, color: '#563B45', fontSize: 11, borderWidth: 1, borderColor: '#EEE7DF' },
  weatherSearchButton: { height: 42, backgroundColor: '#62775C', paddingHorizontal: 16, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  weatherSearchButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  weatherError: { color: '#B85E68', fontSize: 10, lineHeight: 15, marginBottom: 8 },
  weatherEmptyText: { color: '#A18D91', fontSize: 10, lineHeight: 16 },
  weatherResultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  weatherTemperatureBlock: { flex: 1 },
  weatherTemperature: { color: '#536B4D', fontSize: 37, fontWeight: '800' },
  weatherCondition: { color: '#654451', fontSize: 11, fontWeight: '700', marginTop: -2 },
  weatherLocation: { color: '#A18D91', fontSize: 9, marginTop: 4 },
  weatherMetrics: { flex: 1, paddingLeft: 8 },
  weatherMetric: { color: '#806D70', fontSize: 10, marginVertical: 4 },
  weatherAdviceBox: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#EDF2E8', borderRadius: 13, padding: 12, marginTop: 8 },
  weatherAdviceIcon: { fontSize: 21, marginRight: 9 },
  weatherAdviceCopy: { flex: 1 },
  weatherAdviceTitle: { color: '#536B4D', fontSize: 11, fontWeight: '800', marginBottom: 4 },
  weatherAdviceText: { color: '#71816B', fontSize: 10, lineHeight: 15 },
  weatherSourceNote: { color: '#B1A3A2', fontSize: 8, textAlign: 'right', marginTop: 8 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { color: '#563B45', fontSize: 19, fontWeight: '800', letterSpacing: -0.4 },
  sectionCaption: { color: '#A18D91', fontSize: 11, marginTop: 4 },
  sectionSparkle: { color: '#C47B91', fontSize: 25 },
  categoryList: { paddingBottom: 27, gap: 9 },
  categoryChip: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#EDE1DD', backgroundColor: '#FFFFFF', borderRadius: 13, paddingVertical: 10, paddingHorizontal: 13, marginRight: 1 },
  categoryChipSelected: { backgroundColor: '#A96F83', borderColor: '#A96F83' },
  categoryIcon: { color: '#A96F83', fontSize: 13, marginRight: 6 },
  categoryText: { color: '#806B70', fontSize: 11, fontWeight: '600' },
  categoryTextSelected: { color: '#FFFFFF' },
  seeAll: { color: '#A96F83', fontSize: 11, fontWeight: '700' },
  flowerGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  flowerCard: { width: '48.2%', backgroundColor: '#FFFFFF', borderRadius: 17, padding: 8, marginBottom: 13, borderWidth: 1, borderColor: '#F0E7E3' },
  flowerPhotoWrap: { height: 125, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F2E8E4' },
  flowerPhoto: { width: '100%', height: '100%' },
  heartButton: { position: 'absolute', top: 8, right: 8, width: 29, height: 29, borderRadius: 15, backgroundColor: '#FFFFFFE8', alignItems: 'center', justifyContent: 'center' },
  heart: { color: '#9C7B83', fontSize: 19 },
  heartActive: { color: '#C65D79' },
  flowerName: { color: '#5D414A', fontSize: 12, fontWeight: '800', marginTop: 10 },
  flowerSubtitle: { color: '#A18D91', fontSize: 9, marginTop: 4, marginBottom: 5 },
  emptyState: { alignItems: 'center', paddingVertical: 28, backgroundColor: '#FFFFFF', borderRadius: 18, marginBottom: 20 },
  emptyEmoji: { fontSize: 35 },
  emptyTitle: { color: '#563B45', fontWeight: '800', marginTop: 8 },
  emptyText: { color: '#A18D91', fontSize: 11, marginTop: 4 },
  identifyCard: { backgroundColor: '#F4E5E9', borderRadius: 21, padding: 17, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', marginBottom: 15 },
  identifyCopy: { flex: 1, zIndex: 1 },
  identifyEyebrow: { color: '#A16D7D', fontSize: 8, letterSpacing: 1.2, fontWeight: '800' },
  identifyTitle: { color: '#654451', fontSize: 17, fontWeight: '800', marginTop: 7 },
  identifyBody: { color: '#927780', fontSize: 10, lineHeight: 15, marginTop: 5, maxWidth: 215 },
  identifyButton: { backgroundColor: '#A96F83', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, alignSelf: 'flex-start', marginTop: 11 },
  identifyButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  identifyArt: { fontSize: 58, marginLeft: 4 },
  tipCard: { backgroundColor: '#F7F0E5', borderRadius: 18, padding: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 23 },
  tipIconCircle: { width: 43, height: 43, borderRadius: 15, backgroundColor: '#E9E5D7', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  tipIcon: { fontSize: 23 },
  tipCopy: { flex: 1 },
  tipEyebrow: { color: '#9B845D', fontSize: 8, letterSpacing: 1, fontWeight: '800' },
  tipTitle: { color: '#66553E', fontSize: 13, fontWeight: '800', marginTop: 4 },
  tipBody: { color: '#96866F', fontSize: 10, lineHeight: 15, marginTop: 4 },
  footer: { color: '#B69CA2', textAlign: 'center', fontSize: 8, letterSpacing: 1.6, marginBottom: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(48, 34, 39, 0.35)', justifyContent: 'flex-end' },
  detailSheet: { maxHeight: '91%', backgroundColor: '#FFF9F5', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  detailHandle: { width: 42, height: 4, borderRadius: 3, backgroundColor: '#DCCBCB', alignSelf: 'center', marginBottom: 15 },
  detailImage: { width: '100%', height: 210, borderRadius: 18, backgroundColor: '#F2E8E4' },
  detailCategoryPill: { alignSelf: 'flex-start', backgroundColor: '#E8EEE2', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 6, marginTop: 13 },
  detailCategoryText: { color: '#62775C', fontSize: 8, fontWeight: '800', letterSpacing: 1.1 },
  detailQuickFacts: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, marginBottom: 3 },
  detailFactCard: { width: '31.5%', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0E7E3', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  detailFactIcon: { fontSize: 20, marginBottom: 6 },
  detailFactLabel: { color: '#A18D91', fontSize: 7, fontWeight: '800', letterSpacing: 1 },
  detailFactValue: { color: '#563B45', fontSize: 9, fontWeight: '800', marginTop: 5, textAlign: 'center' },
  detailTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 17 },
  detailTitleCopy: { flex: 1 },
  detailName: { color: '#563B45', fontSize: 22, fontWeight: '800' },
  detailScientific: { color: '#A18D91', fontSize: 12, fontStyle: 'italic', marginTop: 4 },
  detailHeart: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#F4E5E9', alignItems: 'center', justifyContent: 'center' },
  detailHeartText: { color: '#C65D79', fontSize: 25 },
  detailDescription: { color: '#806D70', fontSize: 13, lineHeight: 21, marginTop: 15 },
  detailSectionTitle: { color: '#563B45', fontSize: 18, fontWeight: '800', marginTop: 23, marginBottom: 12 },
  careRow: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 15, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#F0E7E3' },
  careIcon: { fontSize: 23, marginRight: 12 },
  careCopy: { flex: 1 },
  careLabel: { color: '#A96F83', fontSize: 9, fontWeight: '800', letterSpacing: 1.2, marginBottom: 5 },
  careText: { color: '#806D70', fontSize: 12, lineHeight: 18 },
  closeDetailButton: { backgroundColor: '#A96F83', paddingVertical: 14, borderRadius: 13, alignItems: 'center', marginTop: 10, marginBottom: 8 },
  closeDetailText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  reminderPrimaryButton: { backgroundColor: '#A96F83', borderRadius: 13, paddingVertical: 14, alignItems: 'center', marginTop: 15, marginBottom: 8 },
  reminderPrimaryButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  detailNoteCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F7F0E5', borderRadius: 15, padding: 14, marginTop: 7, marginBottom: 13 },
  detailNoteIcon: { fontSize: 22, marginRight: 11 },
  detailNoteCopy: { flex: 1 },
  detailNoteTitle: { color: '#66553E', fontSize: 10, fontWeight: '800', marginBottom: 4 },
  detailNoteText: { color: '#96866F', fontSize: 9, lineHeight: 14 },
  careGuideSheet: { backgroundColor: '#FFF9F5', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  reminderSheet: { maxHeight: '91%', backgroundColor: '#FFF9F5', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  reminderFieldLabel: { color: '#A96F83', fontSize: 8, fontWeight: '800', letterSpacing: 1.1, marginTop: 15, marginBottom: 9 },
  reminderChoiceList: { gap: 8, paddingBottom: 3 },
  reminderChoiceChip: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0E7E3', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, marginRight: 2 },
  reminderChoiceChipSelected: { backgroundColor: '#E8EEE2', borderColor: '#A9B99F' },
  reminderChoiceText: { color: '#806D70', fontSize: 9, fontWeight: '700' },
  reminderChoiceTextSelected: { color: '#536B4D' },
  reminderOptionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reminderOption: { minWidth: 88, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0E7E3', borderRadius: 11, paddingHorizontal: 13, paddingVertical: 11, alignItems: 'center' },
  reminderOptionSelected: { backgroundColor: '#F4E5E9', borderColor: '#D8AAB8' },
  reminderOptionText: { color: '#806D70', fontSize: 10, fontWeight: '700' },
  reminderOptionTextSelected: { color: '#A96F83' },
  reminderHelpText: { color: '#A18D91', fontSize: 9, lineHeight: 14, marginTop: 16 },
  guideTipCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#F0E7E3', padding: 14, marginBottom: 10 },
  guideTipIcon: { fontSize: 23, marginRight: 12, marginTop: 1 },
  guideTipCopy: { flex: 1 },
  guideTipTitle: { color: '#563B45', fontSize: 12, fontWeight: '800', marginBottom: 5 },
  guideTipText: { color: '#806D70', fontSize: 11, lineHeight: 17 },
  guideDisclaimer: { color: '#A18D91', fontSize: 9, lineHeight: 14, marginTop: 5, textAlign: 'center' },
  identifySheet: { backgroundColor: '#FFF9F5', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  identifyModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  identifyModalTitleCopy: { flex: 1 },
  identifyModalTitle: { color: '#563B45', fontSize: 22, fontWeight: '800' },
  identifyModalSubtitle: { color: '#A18D91', fontSize: 11, marginTop: 5 },
  modalCloseButton: { width: 35, height: 35, borderRadius: 12, backgroundColor: '#F4E5E9', alignItems: 'center', justifyContent: 'center' },
  modalCloseText: { color: '#A96F83', fontSize: 15, fontWeight: '700' },
  uploadPlaceholder: { height: 175, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#DCC8CD', backgroundColor: '#F8EEF0', alignItems: 'center', justifyContent: 'center', padding: 18, marginBottom: 16 },
  uploadPlaceholderIcon: { fontSize: 42, marginBottom: 9 },
  uploadPlaceholderTitle: { color: '#654451', fontSize: 13, fontWeight: '800' },
  uploadPlaceholderText: { color: '#A18D91', fontSize: 10, marginTop: 5, textAlign: 'center' },
  previewWrap: { marginBottom: 16 },
  selectedPreview: { width: '100%', height: 210, borderRadius: 18, backgroundColor: '#F2E8E4' },
  removePhotoButton: { alignSelf: 'flex-end', marginTop: 8, paddingVertical: 5, paddingHorizontal: 9 },
  removePhotoText: { color: '#A96F83', fontSize: 10, fontWeight: '700' },
  cameraChoiceButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#F0E7E3', padding: 14, marginBottom: 9 },
  galleryChoiceButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#F0E7E3', padding: 14, marginBottom: 12 },
  cameraChoiceIcon: { fontSize: 23, marginRight: 13 },
  choiceTextWrap: { flex: 1 },
  choiceTitle: { color: '#563B45', fontSize: 12, fontWeight: '800' },
  choiceSubtitle: { color: '#A18D91', fontSize: 10, marginTop: 4 },
  choiceArrow: { color: '#A96F83', fontSize: 25 },
  identifySubmitButton: { backgroundColor: '#62775C', borderRadius: 13, paddingVertical: 14, alignItems: 'center', marginBottom: 13 },
  identifySubmitButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  aiResultCard: { backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: '#E5EBDD', padding: 15, marginBottom: 16 },
  aiResultEyebrow: { color: '#78906D', fontSize: 8, letterSpacing: 1.4, fontWeight: '800', marginBottom: 5 },
  aiResultTitle: { color: '#536B4D', fontSize: 14, fontWeight: '800', marginBottom: 8 },
  aiResultText: { color: '#71816B', fontSize: 10, lineHeight: 15 },
  aiSpeciesRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EEF1E9', paddingVertical: 10 },
  aiSpeciesCopy: { flex: 1, paddingRight: 10 },
  aiSpeciesName: { color: '#563B45', fontSize: 11, fontWeight: '800' },
  aiSpeciesScientific: { color: '#A18D91', fontSize: 9, fontStyle: 'italic', marginTop: 3 },
  aiConfidence: { color: '#62775C', fontSize: 12, fontWeight: '800' },
  aiDisclaimer: { color: '#A18D91', fontSize: 8, lineHeight: 13, marginTop: 6 },
  aiErrorCard: { backgroundColor: '#FBEDEF', borderRadius: 13, padding: 13, marginBottom: 15 },
  aiErrorText: { color: '#A64F63', fontSize: 10, lineHeight: 15 },
  historyCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#F0E7E3', padding: 15, marginBottom: 22 },
  remindersCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#F0E7E3', padding: 15, marginBottom: 22 },
  remindersHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  reminderAddSmall: { backgroundColor: '#F4E5E9', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8 },
  reminderAddSmallText: { color: '#A96F83', fontSize: 9, fontWeight: '800' },
  reminderListRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F4EFEB', paddingVertical: 10 },
  reminderListIcon: { width: 39, height: 39, borderRadius: 12, backgroundColor: '#F7F0E5', alignItems: 'center', justifyContent: 'center' },
  reminderListEmoji: { fontSize: 18 },
  reminderListCopy: { flex: 1, marginLeft: 10 },
  reminderListTitle: { color: '#563B45', fontSize: 10, fontWeight: '800' },
  reminderListSubtitle: { color: '#A18D91', fontSize: 9, marginTop: 4 },
  reminderDeleteButton: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#FBEDEF', alignItems: 'center', justifyContent: 'center' },
  reminderDeleteText: { color: '#B85E68', fontSize: 20, lineHeight: 23 },
  reminderEmptyText: { color: '#A18D91', fontSize: 10, lineHeight: 15, paddingVertical: 8 },
  reminderMoreText: { color: '#A96F83', fontSize: 9, fontWeight: '700', marginTop: 7, textAlign: 'right' },
  historyHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  historySubtitle: { color: '#A18D91', fontSize: 9, marginTop: 3 },
  historyCount: { color: '#A96F83', backgroundColor: '#F4E5E9', borderRadius: 9, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, fontSize: 9, fontWeight: '800' },
  historyRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#F4EFEB', paddingVertical: 9 },
  historyThumb: { width: 48, height: 48, borderRadius: 11, backgroundColor: '#F4E5E9' },
  historyCopy: { flex: 1, marginLeft: 11 },
  historyName: { color: '#563B45', fontSize: 11, fontWeight: '800' },
  historyScientific: { color: '#A18D91', fontSize: 9, fontStyle: 'italic', marginTop: 3 },
  historyConfidence: { color: '#62775C', fontSize: 8, fontWeight: '800', marginTop: 4 },
  historyEmpty: { color: '#A18D91', fontSize: 10, lineHeight: 15, paddingVertical: 8 },
  clearHistoryButton: { alignSelf: 'flex-end', paddingVertical: 7, paddingHorizontal: 4 },
  clearHistoryText: { color: '#A96F83', fontSize: 9, fontWeight: '800' },
  comingSoonNote: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8EEE2', borderRadius: 13, padding: 12 },
  comingSoonIcon: { fontSize: 18, marginRight: 9 },
  comingSoonText: { flex: 1, color: '#62775C', fontSize: 10, lineHeight: 15 },
  profileSheet: { backgroundColor: '#FFF9F5', borderTopLeftRadius: 27, borderTopRightRadius: 27, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  profileTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 22 },
  profileAvatarLarge: { width: 58, height: 58, borderRadius: 20, backgroundColor: '#F4E5E9', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  profileAvatarEmoji: { fontSize: 30 },
  profileHeadingCopy: { flex: 1 },
  profileWelcome: { color: '#A96F83', fontSize: 8, letterSpacing: 1.1, fontWeight: '800' },
  profileTitle: { color: '#563B45', fontSize: 17, fontWeight: '800', marginTop: 4 },
  profileSubtitle: { color: '#A18D91', fontSize: 9, marginTop: 3 },
  profileStatsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EDF2E8', borderRadius: 16, paddingVertical: 17, marginBottom: 15 },
  profileStat: { flex: 1, alignItems: 'center' },
  profileStatNumber: { color: '#536B4D', fontSize: 24, fontWeight: '800' },
  profileStatLabel: { color: '#71816B', fontSize: 8, letterSpacing: 1, fontWeight: '800', marginTop: 4 },
  profileStatDivider: { width: 1, height: 34, backgroundColor: '#D6E0CF' },
  profileAction: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0E7E3', borderRadius: 15, padding: 14, marginBottom: 9 },
  profileActionIcon: { color: '#A96F83', fontSize: 23, marginRight: 13, width: 27, textAlign: 'center' },
  profileActionCopy: { flex: 1 },
  profileActionTitle: { color: '#563B45', fontSize: 11, fontWeight: '800' },
  profileActionSubtitle: { color: '#A18D91', fontSize: 9, marginTop: 4 },
  profileFooter: { color: '#B69CA2', textAlign: 'center', fontSize: 8, letterSpacing: 1.3, marginTop: 13 },
  screenIntro: { marginBottom: 22, paddingTop: 3 },
  pageTitle: { color: '#563B45', fontSize: 27, fontWeight: '800', letterSpacing: -0.8, marginTop: 7 },
  pageSubtitle: { color: '#A18D91', fontSize: 11, marginTop: 5, lineHeight: 17 },
  catalogueHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  catalogueCount: { color: '#A96F83', fontSize: 10, fontWeight: '700', backgroundColor: '#F4E5E9', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  exploreNote: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8EEE2', borderRadius: 16, padding: 14, marginBottom: 20 },
  exploreNoteIcon: { fontSize: 25, marginRight: 11 },
  exploreNoteTitle: { color: '#536B4D', fontSize: 11, fontWeight: '800' },
  exploreNoteText: { color: '#71816B', fontSize: 9, lineHeight: 14, marginTop: 4 },
  favoriteSummary: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F4E5E9', borderRadius: 18, padding: 16, marginBottom: 20 },
  favoriteSummaryIcon: { color: '#A96F83', fontSize: 31, marginRight: 12 },
  favoriteSummaryTitle: { color: '#654451', fontSize: 13, fontWeight: '800' },
  favoriteSummaryText: { color: '#927780', fontSize: 9, marginTop: 4 },
  favoriteSummaryFlower: { fontSize: 34 },
  favoriteEmpty: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 28, marginTop: 10, borderWidth: 1, borderColor: '#F0E7E3' },
  favoriteEmptyIcon: { fontSize: 43, marginBottom: 10 },
  primaryAction: { backgroundColor: '#A96F83', borderRadius: 11, paddingHorizontal: 17, paddingVertical: 11, marginTop: 17 },
  primaryActionText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  cameraHero: { backgroundColor: '#F4E5E9', borderRadius: 22, alignItems: 'center', padding: 22, marginBottom: 18 },
  cameraHeroFlower: { fontSize: 66, marginBottom: 9 },
  cameraHeroTitle: { color: '#654451', fontSize: 19, fontWeight: '800' },
  cameraHeroText: { color: '#927780', fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 7, maxWidth: 270 },
  cameraMainButton: { backgroundColor: '#A96F83', borderRadius: 12, paddingHorizontal: 19, paddingVertical: 13, marginTop: 17 },
  cameraMainButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  uploadedPhotoCard: { backgroundColor: '#FFFFFF', borderRadius: 17, padding: 9, borderWidth: 1, borderColor: '#F0E7E3', marginBottom: 20 },
  uploadedPhoto: { width: '100%', height: 190, borderRadius: 12 },
  uploadedPhotoFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 5, paddingTop: 11, paddingBottom: 4 },
  uploadedPhotoTitle: { color: '#563B45', fontSize: 11, fontWeight: '800' },
  changePhotoText: { color: '#A96F83', fontSize: 10, fontWeight: '700' },
  cameraSteps: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, marginBottom: 15, borderWidth: 1, borderColor: '#F0E7E3' },
  cameraStep: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  cameraStepNumber: { color: '#A96F83', fontSize: 10, fontWeight: '800', backgroundColor: '#F4E5E9', borderRadius: 9, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 6, marginRight: 10 },
  cameraStepText: { color: '#806D70', fontSize: 10, lineHeight: 15, flex: 1 },
  identificationNotice: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8EEE2', borderRadius: 14, padding: 13, marginBottom: 20 },
  identificationNoticeIcon: { fontSize: 20, marginRight: 9 },
  identificationNoticeText: { flex: 1, color: '#62775C', fontSize: 10, lineHeight: 15 },
  profileHeroCard: { backgroundColor: '#E8EEE2', borderRadius: 22, alignItems: 'center', padding: 20, marginBottom: 24 },
  profileHeroTitle: { color: '#465A43', fontSize: 18, fontWeight: '800', marginTop: 10 },
  profileHeroSubtitle: { color: '#71816B', fontSize: 10, marginTop: 4 },
  settingsCard: { backgroundColor: '#FFFFFF', borderRadius: 17, borderWidth: 1, borderColor: '#F0E7E3', padding: 15, marginTop: 10, marginBottom: 20 },
  settingsTitle: { color: '#563B45', fontSize: 12, fontWeight: '800', marginBottom: 8 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F4EFEB' },
  settingsIcon: { fontSize: 20, marginRight: 12, width: 25, textAlign: 'center' },
  settingsValue: { color: '#A96F83', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  bottomBar: { height: 68, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#F0E7E3', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingBottom: 4 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navIcon: { color: '#B6A7A9', fontSize: 22, height: 25 },
  navIconSelected: { color: '#A96F83' },
  navLabel: { color: '#B6A7A9', fontSize: 9, marginTop: 3 },
  navLabelSelected: { color: '#A96F83', fontWeight: '800' },
});
