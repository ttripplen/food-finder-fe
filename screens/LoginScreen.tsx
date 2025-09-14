import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert } from "react-native";
import Icon from 'react-native-vector-icons/FontAwesome';
import { API_URL } from '@env';
import AsyncStorage from "@react-native-async-storage/async-storage";

const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert("Login Failed", data.message || "Email hoặc mật khẩu không đúng");
        return;
      }

      // Lưu các thông tin user vào AsyncStorage
      await AsyncStorage.setItem('userId', data._id);
      await AsyncStorage.setItem('userName', data.username);
      await AsyncStorage.setItem('userAvatar', data.avatar || '');
      await AsyncStorage.setItem('token', data.token);

      if (data.role === "Booking Staff" && data.restaurantId) {
        // 🔧 FIX: Handle different restaurantId formats
        const restaurantIdValue = typeof data.restaurantId === 'object'
          ? data.restaurantId.$oid || data.restaurantId._id || data.restaurantId
          : data.restaurantId;

        if (restaurantIdValue) {
          await AsyncStorage.setItem('restaurantId', restaurantIdValue);
        } else {
          console.warn('⚠️ [LOGIN] Could not extract restaurantId value');
        }

        // ✅ FIX: Lưu staffId cho Booking Staff
        await AsyncStorage.setItem('staffId', data._id);
      }

      // Điều hướng dựa vào role
      if (data.role === "Super Admin") {
        navigation.replace("AdminTabs");
      } else if (data.role === "Booking Staff") {
        navigation.replace("BookingStaffTabs");
      } else {
        navigation.replace("CustomerTabs");
      }
    } catch (error) {
      console.error("Login Error:", error);
      Alert.alert("Error", "Đã có lỗi xảy ra, vui lòng thử lại.");
    }
  };


  return (
    <View style={styles.container}>
      <Image source={require("../assets/login.jpg")} style={styles.image} />
      <View style={styles.welcomeText}>
        <Text style={styles.welcomeTextContent}>HI! WELCOME</Text>
        <Text style={styles.welcomeContent}>We are happy to see you again!</Text>
      </View>
      <View style={styles.loginBox}>
        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#999"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <View style={styles.footer}>
          <Text style={styles.link}>Forgot password?</Text>
          <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
            <Icon name="arrow-right" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate("Register")}>
          <Text style={styles.buttonText}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff"
  },
  image: {
    width: "120%",
    height: "65%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  welcomeText: {
    marginBottom: 250,
    paddingRight: 0,
  },
  welcomeTextContent: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#316fb6",
    textAlign: "right",
    textShadowRadius: 4,
  },
  welcomeContent: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#316fb6",
    textAlign: "right",
    textShadowRadius: 4,
  },
  loginBox: {
    width: "100%",
    height: "50%",
    backgroundColor: "#f8eba8",
    borderRadius: 0,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 35,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    position: "absolute",
    bottom: 0,
    justifyContent: "center",
  },
  input: {
    width: "100%",
    backgroundColor: "#fbfcee",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    color: "#333",
  },
  loginButton: {
    width: 50,
    height: 50,
    backgroundColor: "#316fb6",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",

  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 10,
    alignItems: "center",
  },
  link: {
    color: "#316fb6",
    fontSize: 14,
    fontWeight: "bold",
    textAlignVertical: "center",
  },
  button: {
    backgroundColor: "#316fb6",
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
    width: "100%",
    paddingTop: 15,
    marginTop: 15,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-end"
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
    paddingBottom: 5,
  },
});

export default LoginScreen;