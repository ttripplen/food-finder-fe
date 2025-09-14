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
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '@env';

const EditProfileScreen = ({ navigation }: any) => {
    const [userId, setUserId] = useState('');
    const [avatar, setAvatar] = useState('https://cdn-icons-png.flaticon.com/512/149/149071.png');
    const [profile, setProfile] = useState({
        username: '',
        email: '',
        phone: '',
        birthday: '',
        placeDefault: '',
    });
    const [originalProfile, setOriginalProfile] = useState({ ...profile });
    const [hasChanges, setHasChanges] = useState(false);
    const [errors, setErrors] = useState({
        email: '',
        phone: '',
    });

    const validateEmail = (email: string): boolean => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const validatePhone = (phone: string): boolean => {
        const cleanPhone = phone.replace(/\s+/g, '');

        const vietnamPhoneRegex = /^0\d{9}$/;

        const vietnamPhoneWithCountryCode = /^\+84\d{9}$/;

        return vietnamPhoneRegex.test(cleanPhone) || vietnamPhoneWithCountryCode.test(cleanPhone);
    };

    const validateForm = (): boolean => {
        const newErrors = { email: '', phone: '' };
        let isValid = true;

        if (profile.email && !validateEmail(profile.email)) {
            newErrors.email = 'Email không hợp lệ';
            isValid = false;
        }

        if (profile.phone && !validatePhone(profile.phone)) {
            newErrors.phone = 'Số điện thoại phải bắt đầu bằng 0 và có 10 chữ số, hoặc +84 và 9 chữ số';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    useEffect(() => {
        const fetchProfile = async () => {
            const id = await AsyncStorage.getItem('userId');
            if (!id) return;
            setUserId(id);

            try {
                const res = await fetch(`${API_URL}/api/user/get-profile/${id}`);
                const data = await res.json();

                if (res.ok) {
                    const { username, email, phone, birthday, placeDefault, avatar } = data;
                    const newProfile = {
                        username,
                        email,
                        phone,
                        birthday: birthday || '',
                        placeDefault: placeDefault || '',
                    };
                    setProfile(newProfile);
                    setOriginalProfile(newProfile);
                    if (avatar) setAvatar(avatar);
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
        setHasChanges(JSON.stringify(profile) !== JSON.stringify(originalProfile));
        if (errors.email || errors.phone) {
            validateForm();
        }
    }, [profile]);

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            alert('Permission denied');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 1,
        });

        if (!result.canceled && result.assets.length > 0) {
            setAvatar(result.assets[0].uri);
            setHasChanges(true);
        }
    };

    const handleSave = async () => {
        if (!validateForm()) {
            Alert.alert('Lỗi', 'Vui lòng kiểm tra lại thông tin đã nhập');
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/user/update-profile/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...profile,
                    avatar,
                    placeDefault: profile.placeDefault,
                }),
            });

            const data = await response.json();
            if (!response.ok) {
                Alert.alert('Lỗi', data.message || 'Cập nhật thất bại');
                return;
            }

            Alert.alert('Thành công', 'Thông tin đã được cập nhật');
            setOriginalProfile({ ...profile });
            setHasChanges(false);
            setErrors({ email: '', phone: '' });
        } catch (err) {
            console.error('Update error:', err);
            Alert.alert('Lỗi', 'Không thể cập nhật');
        }
    };

    const ProfileInput = ({ label, value, onChange, error }: any) => (
        <View style={styles.inputContainer}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={[styles.input, error && styles.inputError]}
                value={value}
                onChangeText={onChange}
                placeholder={`Nhập ${label.toLowerCase()}`}
            />
            {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );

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
                        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('CustomerTabs', { screen: 'Profile' })}>
                            <Icon name="chevron-left" size={16} color="#3971b8" />
                        </TouchableOpacity>
                    </View>
                    <View style={styles.avatarContainer}>
                        <Image
                            source={{ uri: avatar }}
                            style={styles.avatar}
                        />
                        <TouchableOpacity style={styles.cameraIcon} onPress={pickImage}>
                            <Icon name="camera" size={18} color="#fbfcee" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.infoContainer}>
                        <ProfileInput
                            label="Tên tài khoản"
                            value={profile.username}
                            onChange={(text: any) => setProfile({ ...profile, username: text })}
                        />
                        <ProfileInput
                            label="Email"
                            value={profile.email}
                            onChange={(text: any) => setProfile({ ...profile, email: text })}
                            error={errors.email}
                        />
                        <ProfileInput
                            label="Số điện thoại"
                            value={profile.phone}
                            onChange={(text: any) => setProfile({ ...profile, phone: text })}
                            error={errors.phone}
                        />
                        <ProfileInput
                            label="Ngày sinh"
                            value={profile.birthday}
                            onChange={(text: any) => setProfile({ ...profile, birthday: text })}
                        />
                        <ProfileInput
                            label="Địa chỉ"
                            value={profile.placeDefault}
                            onChange={(text: any) => setProfile({ ...profile, placeDefault: text })}
                        />
                    </View>

                    {hasChanges && (
                        <View style={styles.fullButtonContainer}>
                            <TouchableOpacity onPress={handleSave} style={styles.fullButton}>
                                <Text style={styles.fullButtonText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const ProfileInput = ({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (text: string) => void;
}) => (
    <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
            style={styles.input}
            value={value}
            onChangeText={onChange}
            placeholder={label}
            placeholderTextColor="#aaa"
        />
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
        alignSelf: 'flex-start',
        marginTop: 20,
        marginBottom: 10,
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
    cameraIcon: {
        position: 'absolute',
        bottom: 0,
        right: -5,
        backgroundColor: '#a8b874',
        borderRadius: 20,
        padding: 6,
        borderWidth: 2,
        borderColor: '#fbfcee',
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
    input: {
        fontSize: 16,
        color: '#000',
        paddingVertical: 6,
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

    inputContainer: {
        marginBottom: 15,
    },
    inputError: {
        borderColor: '#ff4444',
    },
    errorText: {
        color: '#ff4444',
        fontSize: 12,
        marginTop: 4,
    },
});

export default EditProfileScreen;
