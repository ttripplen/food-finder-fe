import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@env';

const ChangePassword = ({ navigation }: any) => {
    const [userId, setUserId] = useState('');
    const [avatar, setAvatar] = useState('https://cdn-icons-png.flaticon.com/512/149/149071.png');
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [hasChanges, setHasChanges] = useState(false);
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false,
    });

    useEffect(() => {
        const fetchProfile = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (!id) return;
            setUserId(id);

            try {
                const res = await fetch(`${API_URL}/api/user/get-profile/${id}`);
                const data = await res.json();

                if (res.ok) {
                    if (data.avatar) setAvatar(data.avatar);
                } else {
                    Alert.alert('Lỗi', data.message || 'Không thể lấy dữ liệu người dùng');
                }
            } catch (err) {
                console.error('Fetch profile error:', err);
            }
        };

        fetchProfile();
    }, []);

    useEffect(() => {
        const { currentPassword, newPassword, confirmPassword } = passwordData;
        setHasChanges(currentPassword !== '' && newPassword !== '' && confirmPassword !== '');
    }, [passwordData]);

    const validatePasswords = () => {
        const { currentPassword, newPassword, confirmPassword } = passwordData;

        if (!currentPassword || !newPassword || !confirmPassword) {
            Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin');
            return false;
        }

        if (newPassword.length < 6) {
            Alert.alert('Lỗi', 'Mật khẩu mới phải có ít nhất 6 ký tự');
            return false;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Lỗi', 'Mật khẩu mới và xác nhận mật khẩu không khớp');
            return false;
        }

        if (currentPassword === newPassword) {
            Alert.alert('Lỗi', 'Mật khẩu mới phải khác mật khẩu hiện tại');
            return false;
        }

        return true;
    };

    const handleChangePassword = async () => {
        if (!validatePasswords()) return;
        try {
            const response = await fetch(`${API_URL}/api/user/change-password/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                Alert.alert('Lỗi', data.message || 'Đổi mật khẩu thất bại');
                return;
            }

            Alert.alert(
                'Thành công',
                'Mật khẩu đã được thay đổi thành công!',
                [
                    {
                        text: 'Tiếp tục đổi',
                        style: 'cancel',
                        onPress: () => {
                            setPasswordData({
                                currentPassword: '',
                                newPassword: '',
                                confirmPassword: '',
                            });
                            setHasChanges(false);
                        }
                    },
                    {
                        onPress: () => {
                            navigation.navigate('CustomerTabs', { screen: 'Profile' });
                        }
                    }
                ]
            );
        } catch (err) {
            console.error('Change password error:', err);
            Alert.alert('Lỗi', 'Không thể đổi mật khẩu');
        }
    };

    const togglePasswordVisibility = (field: keyof typeof showPasswords) => {
        setShowPasswords(prev => ({
            ...prev,
            [field]: !prev[field]
        }));
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={styles.contentContainer}>
                    <View style={styles.backgroundImage}>
                        <Image
                            source={{ uri: avatar }}
                            style={styles.backgroundAvatar}
                            blurRadius={10}
                        />
                    </View>

                    <View style={{ width: '100%', alignItems: 'flex-start' }}>
                        <TouchableOpacity
                            style={styles.backButton}
                            onPress={() => navigation.navigate('CustomerTabs', { screen: 'Profile' })}
                        >
                            <Icon name="chevron-left" size={16} color="#3971b8" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.avatarContainer}>
                        <Image
                            source={{ uri: avatar }}
                            style={styles.avatar}
                        />
                    </View>

                    <View style={styles.infoContainer}>
                        <PasswordInput
                            label="Mật khẩu hiện tại"
                            value={passwordData.currentPassword}
                            onChange={(text) => setPasswordData({ ...passwordData, currentPassword: text })}
                            showPassword={showPasswords.current}
                            onToggleVisibility={() => togglePasswordVisibility('current')}
                        />
                        <PasswordInput
                            label="Mật khẩu mới"
                            value={passwordData.newPassword}
                            onChange={(text) => setPasswordData({ ...passwordData, newPassword: text })}
                            showPassword={showPasswords.new}
                            onToggleVisibility={() => togglePasswordVisibility('new')}
                        />
                        <PasswordInput
                            label="Xác nhận mật khẩu mới"
                            value={passwordData.confirmPassword}
                            onChange={(text) => setPasswordData({ ...passwordData, confirmPassword: text })}
                            showPassword={showPasswords.confirm}
                            onToggleVisibility={() => togglePasswordVisibility('confirm')}
                        />
                    </View>

                    {hasChanges && (
                        <View style={styles.fullButtonContainer}>
                            <TouchableOpacity onPress={handleChangePassword} style={styles.fullButton}>
                                <Text style={styles.fullButtonText}>Đổi mật khẩu</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const PasswordInput = ({
    label,
    value,
    onChange,
    showPassword,
    onToggleVisibility,
}: {
    label: string;
    value: string;
    onChange: (text: string) => void;
    showPassword: boolean;
    onToggleVisibility: () => void;
}) => (
    <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.passwordContainer}>
            <TextInput
                style={styles.passwordInput}
                value={value}
                onChangeText={onChange}
                placeholder={label}
                placeholderTextColor="#aaa"
                secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={onToggleVisibility} style={styles.eyeIcon}>
                <Icon
                    name={showPassword ? "eye" : "eye-slash"}
                    size={16}
                    color="#888"
                />
            </TouchableOpacity>
        </View>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },
    contentContainer: {
        alignItems: 'center',
        padding: 20,
        paddingTop: 50,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 20,
        color: '#3971b8',
    },
    backgroundImage: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 240,
        zIndex: -1,
    },
    backgroundAvatar: {
        width: '100%',
        height: '100%',
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 20,
        marginTop: 10,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 3,
        borderColor: '#fff',
    },
    infoContainer: {
        width: '100%',
        backgroundColor: 'rgba(248, 235, 168,0.9)',
        padding: 10,
        borderRadius: 10,
        marginBottom: 20,
    },
    row: {
        borderBottomWidth: 1,
        borderBottomColor: '#a8b874',
        paddingVertical: 12,
    },
    label: {
        color: '#888',
        fontSize: 14,
        marginBottom: 4,
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    passwordInput: {
        flex: 1,
        fontSize: 16,
        color: '#000',
        paddingVertical: 6,
    },
    eyeIcon: {
        padding: 5,
    },
    fullButtonContainer: {
        width: '100%',
    },
    fullButton: {
        backgroundColor: '#3971b8',
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        height: 50,
        width: '100%',
    },
    fullButtonText: {
        color: '#fbfcee',
        fontSize: 16,
        fontWeight: 'bold',
    },
    backButton: {
        backgroundColor: '#f8eba8',
        padding: 14,
        borderRadius: 25,
    },
});

export default ChangePassword;