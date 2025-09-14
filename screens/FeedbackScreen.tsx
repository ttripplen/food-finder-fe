import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TextInput,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Icon from 'react-native-vector-icons/FontAwesome';
import axios from 'axios';
import { API_URL } from '@env';

import { useRoute, RouteProp } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
interface Review {
    _id: string;
    restaurantId: string;
    restaurantName: string;
    restaurantImage: string;
    userName: string;
    userAvatar: string;
    rating: number;
    comment: string;
    photo?: string;
    createdAt: string;
}

type FeedbackRouteParams = {
    restaurantId: string;
    restaurantName: string;
    restaurantImage: string;
    mode?: 'edit';
    review?: Review;
};
type RootStackParamList = { Feedback: FeedbackRouteParams; };

const FeedBackScreen = ({ navigation }: any) => {
    const route = useRoute<RouteProp<RootStackParamList, 'Feedback'>>();
    const { restaurantId, restaurantName, restaurantImage, mode, review } = route.params;

    const [rating, setRating] = useState(4);
    const [comment, setComment] = useState('');
    const [imageUri, setImageUri] = useState<string | null>(null);

    const [userId, setUserId] = useState<string>('');
    const [userName, setUserName] = useState<string>('');
    const [userAvatar, setUserAvatar] = useState<string>('');

    const [activeItemId, setActiveItemId] = useState<string | null>(null);
    const [reviewData, setReviewData] = useState<Review[]>([]);

    useEffect(() => {
        (async () => {
            const uid = await AsyncStorage.getItem('userId');
            const uname = await AsyncStorage.getItem('userName');
            const uavatar = await AsyncStorage.getItem('userAvatar');
            if (uid) setUserId(uid);
            if (uname) setUserName(uname);
            if (uavatar) setUserAvatar(uavatar);
            if (mode === 'edit' && review) {
                setRating(review.rating);
                setComment(review.comment);
                if (review.photo) setImageUri(review.photo);
            }
        })();
    }, []);

    const handlePickImage = async () => {
        Alert.alert('Upload Image', 'Choose a method', [
            {
                text: 'Take Photo',
                onPress: async () => {
                    const { status } = await ImagePicker.requestCameraPermissionsAsync();
                    if (status !== 'granted') { Alert.alert('Permission Denied'); return; }
                    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 1 });
                    if (!result.canceled) setImageUri(result.assets[0].uri);
                },
            },
            {
                text: 'Choose from Library',
                onPress: async () => {
                    const result = await ImagePicker.launchImageLibraryAsync({
                        mediaTypes: ImagePicker.MediaTypeOptions.Images,
                        allowsEditing: true,
                        quality: 1,
                    });
                    if (!result.canceled) setImageUri(result.assets[0].uri);
                }
            },
            { text: 'Cancel', style: 'cancel' }
        ]);
    };

    const handleSubmit = async () => {
        if (!comment.trim()) {
            Alert.alert('Vui lòng nhập comment.');
            return;
        }

        const payload = {
            restaurantId,
            restaurantName,
            restaurantImage,
            userId,
            userName,
            userAvatar: userAvatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
            rating,
            comment,
            photo: imageUri || ''
        };

        try {
            if (mode === 'edit' && review) {
                await axios.put(`${API_URL}/api/review/${review._id}`, payload);
                Alert.alert('Đánh giá đã được cập nhật!');
            } else {

                await axios.post(`${API_URL}/api/review`, payload);
                Alert.alert('Đánh giá đã được gửi, cảm ơn bạn đã feedback!');
            }
            navigation.goBack();
        } catch (err: any) {
            console.error('❌ Lỗi khi gửi/cập nhật đánh giá:', err.response?.data || err.message);
            Alert.alert('❌ Gửi đánh giá thất bại:', err.response?.data?.error || err.message);
        }
    };


    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Icon name="arrow-left" size={16} color="#a8b874" />
                </TouchableOpacity>
                <Text style={styles.title}>Write a review for</Text>
            </View>

            <Image
                source={
                    restaurantImage
                        ? { uri: restaurantImage }
                        : require('../assets/loading.png')
                }
                style={styles.image}
            />
            <Text style={styles.name}>
                {restaurantName || 'Unknown Restaurant'}
            </Text>

            <View style={styles.starContainer}>
                {[1, 2, 3, 4, 5].map((i) => (
                    <TouchableOpacity key={i} onPress={() => setRating(i)}>
                        <FontAwesome
                            name="star"
                            size={30}
                            color={i <= rating ? '#e6c44f' : '#f6e6a5'}
                        />
                    </TouchableOpacity>
                ))}
            </View>

            <TextInput
                style={styles.textInput}
                placeholder="What did you like or dislike?"
                multiline
                value={comment}
                onChangeText={setComment}
            />

            <TouchableOpacity style={styles.uploadBox} onPress={handlePickImage}>
                {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.uploadedImage} />
                ) : (
                    <>
                        <FontAwesome name="camera" size={24} color="#3971b8" />
                        <Text style={styles.uploadText}>Add a photo or video</Text>
                    </>
                )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
                <Text style={styles.submitText}>Submit</Text>
            </TouchableOpacity>
        </View>
    );
}

export default FeedBackScreen;

const styles = StyleSheet.create({
    container: { flex: 1, padding: 20, backgroundColor: '#fbfcee' },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 10,
    },
    backButton: {
        marginRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f8eba8',
        padding: 14,
        borderRadius: 25,
    },
    title: {
        fontSize: 17,
        lineHeight: 20,
        includeFontPadding: false,
        textAlignVertical: 'center',
        color: '#343b1b',
    },
    image: { width: 140, height: 140, borderRadius: 8, alignSelf: 'center' },
    name: {
        fontSize: 20,
        fontWeight: 'bold',
        textAlign: 'center',
        marginVertical: 12,
        color: '#3971b8',
    },
    starContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginVertical: 8,
    },
    textInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        height: 100,
        padding: 12,
        textAlignVertical: 'top',
        marginTop: 12,
        marginBottom: 16,
    },
    uploadBox: {
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: '#aaa',
        borderRadius: 8,
        height: 100,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    uploadText: {
        marginTop: 6,
        color: '#3971b8',
        fontWeight: '500',
    },
    uploadedImage: {
        width: '100%',
        height: '100%',
        borderRadius: 8,
        resizeMode: 'contain',
    },
    submitButton: {
        backgroundColor: '#3971b8',
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: 'center',
    },
    submitText: { color: '#fbfcee', fontSize: 16, fontWeight: '600' },
});