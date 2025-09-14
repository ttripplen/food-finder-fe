import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Switch,
    Image,
    Alert
} from "react-native";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ScrollView } from "react-native-gesture-handler";
import { API_URL } from "@env";

const ProfileScreen = ({ navigation }: any) => {
    const [pushNotifications, setPushNotifications] = useState(true);
    const [followRequest, setFollowRequest] = useState(true);
    const [promotions, setPromotions] = useState(false);
    const [user, setUser] = useState({
        avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
        username: '',
        placeDefault: '',
    });

    const handleLogout = () => {
        alert("You have logged out!");
        navigation.navigate("Login");
    };

    useEffect(() => {
        const fetchUser = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (!id) return;

            try {
                const res = await fetch(`${API_URL}/api/user/get-profile/${id}`);
                const data = await res.json();

                if (res.ok) {
                    setUser({
                        avatar: data.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                        username: data.username || '',
                        placeDefault: data.placeDefault || '',
                    });
                } else {
                    Alert.alert("Lỗi", data.message || "Không thể lấy dữ liệu người dùng");
                }
            } catch (err) {
                console.error("Lỗi khi lấy dữ liệu người dùng:", err);
            }
        };

        fetchUser();
    }, []);

    return (
        <View style={styles.container}>
            <View style={styles.inforBox}>
                <Image
                    source={{ uri: user.avatar }}
                    style={styles.avatar}
                />
                <Text style={styles.name}>{user.username}</Text>
                <Text style={styles.address}>{user.placeDefault}</Text>

            </View>
            <ScrollView style={styles.content}>
                <View style={styles.contain}>
                    <Text style={styles.sectionTitle}>Tài khoản của bạn</Text>
                    <TouchableOpacity
                        style={styles.menuItem}
                        onPress={() => navigation.navigate('Edit')}
                    >
                        <Text style={styles.menuText}>Chỉnh sửa hồ sơ</Text>
                        <Feather name="chevron-right" size={20} color="#aaa" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('ChangePassword')}>
                        <Text style={styles.menuText}>Thay đổi mật khẩu</Text>
                        <Feather name="chevron-right" size={20} color="#aaa" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('AllReview')}>
                        <Text style={styles.menuText}>Địa điểm đã đánh giá</Text>
                        <Feather name="chevron-right" size={20} color="#aaa" />
                    </TouchableOpacity>

                </View>
                <View style={styles.contain}>
                    <Text style={styles.sectionTitle}>Thông báo</Text>
                    <View style={styles.switchContainer}>
                        <Text style={styles.menuText}>Bật thông báo</Text>
                        <Switch
                            value={pushNotifications}
                            onValueChange={setPushNotifications}
                            trackColor={{ false: "#ccc", true: "#e3ecc8" }}
                            thumbColor={pushNotifications ? "#c8d69b" : "#fff"}
                        />
                    </View>
                    <View style={styles.switchContainer}>
                        <Text style={styles.menuText}>Cho phép theo dõi</Text>
                        <Switch value={followRequest}
                            onValueChange={setFollowRequest}
                            trackColor={{ false: "#ccc", true: "#e3ecc8" }}
                            thumbColor={followRequest ? "#c8d69b" : "#fff"} />
                    </View>
                    <View style={styles.switchContainer}>
                        <Text style={styles.menuText}>Thông báo về ưu đãi</Text>
                        <Switch
                            value={promotions}
                            onValueChange={setPromotions}
                            trackColor={{ false: "#ccc", true: "#e3ecc8" }}
                            thumbColor={promotions ? "#c8d69b" : "#fff"}
                        />
                    </View>
                </View>
                <View style={styles.contain}>
                    <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                        <Text style={styles.logoutText}>Đăng xuất</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fbfcee",
    },
    content: {
        marginTop: 240,
    },
    contain: {
        paddingHorizontal: 20,
    },
    inforBox: {
        flex: 1,
        width: "100%",
        height: 240,
        backgroundColor: "#3971b8",
        borderRadius: 0,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        padding: 35,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 10,
        position: "absolute",
        top: 0,
        justifyContent: "center",
        borderLeftWidth: 5,
        borderRightWidth: 5,
        borderBottomWidth: 5,
        borderColor: "#c8d69b",
    },
    inforTitle: {
        color: '#fbfcee',
        fontSize: 18,
        fontWeight: '500',
        marginBottom: 16,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        marginBottom: 16,
    },
    name: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#f6e6a5',
    },
    address: {
        fontSize: 14,
        color: '#e0e0e0',
        marginTop: 4,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "bold",
        marginTop: 20,
        marginBottom: 10,
        color: "#a8b874"
    },
    menuItem: {
        backgroundColor: "#fff",
        padding: 15,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    menuText: {
        fontSize: 16,
        color: "#45413E",
    },
    switchContainer: {
        backgroundColor: "#fff",
        padding: 15,
        borderRadius: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 5,
        elevation: 3,
    },
    logoutButton: {
        marginTop: 30,
        marginBottom: 30,
        backgroundColor: "#a8b874",
        padding: 15,
        borderRadius: 10,
        alignItems: "center",
    },
    logoutText: {
        color: "#fbfcee",
        fontSize: 16,
        fontWeight: "bold",
    },
});

export default ProfileScreen;