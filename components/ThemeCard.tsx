import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { View } from "./Themed";
import { router } from "expo-router";

const GRADIENT_COLORS: readonly [string, string, ...string[]][] = [
    ['#667eea', '#764ba2'],
    ['#f093fb', '#f5576c'],
    ['#4facfe', '#00f2fe'],
    ['#43e97b', '#38f9d7'],
    ['#fa709a', '#fee140'],
    ['#30cfd0', '#330867'],
  ];

interface ThemeCardType {
  id: string;
  name: string;
  created_at: string;
  index: number;
}

const ThemeCard = ({ id, name, created_at, index }: ThemeCardType) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/(protected)/theme/${id}`)}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={getGradientForIndex(index)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.cardContent}>
          <Text style={styles.title}>{name}</Text>
          <Text style={styles.themeSubtitle}>
            {new Date(created_at).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short'
            })}
          </Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const getGradientForIndex = (index: number) => {
    return GRADIENT_COLORS[index % GRADIENT_COLORS.length];
  };

  const styles = StyleSheet.create({
    card: {
      width: '48%',
      height: 140,
      marginBottom: 0,
    },
    gradient: {
      flex: 1,
      borderRadius: 20,
      padding: 20,
      justifyContent: 'flex-end',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 6,
    },
    cardContent: {
      gap: 6,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: '#fff',
      marginBottom: 4,
    },
    themeSubtitle: {
      fontSize: 13,
      color: 'rgba(255, 255, 255, 0.85)',
      fontWeight: '500',
    },
  });

  export { ThemeCard };