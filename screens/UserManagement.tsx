import { API_URL } from '@env';
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    Alert,
    FlatList,
    Switch,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/FontAwesome';
import { Picker } from '@react-native-picker/picker';


interface User {
    _id: string;
    email: string;
    phone: string;
    username: string;
    placeDefault: string;
    role: 'Super Admin' | 'Customer' | 'Booking Staff';
    logins: number;
    reviews: number;
    isActive: boolean;
    lastActivity: string;
    createdAt: string;
    avatar?: string;
    birthday?: string;

}

interface UserForm {
    username: string;
    email: string;
    phone: string;
    role: 'Super Admin' | 'Booking Staff';
    password: string;
    confirmPassword: string;
    placeDefault?: string;
    restaurantId?: string;
}

interface ActivityLog {
    id: number;
    action: string;
    time: string;
    ip: string;
}

interface Restaurant {
    _id: string;
    name: string;
    address: string;
    image?: string;
}

const UserManagement = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedRole, setSelectedRole] = useState('All');
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [showUserDetail, setShowUserDetail] = useState(false);
    const [showActivityLog, setShowActivityLog] = useState(false);
    const [showUserForm, setShowUserForm] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [userActivities, setUserActivities] = useState<ActivityLog[]>([]);

    const [userForm, setUserForm] = useState<UserForm>({
        username: '',
        email: '',
        phone: '',
        role: 'Booking Staff',
        password: '',
        confirmPassword: '',
        placeDefault: '',
    });

    const roles = ['All', 'Super Admin', 'Customer', 'Booking Staff'];
    const addableRoles = ['Super Admin', 'Booking Staff'];

    //Booking Staff
    const [availableRestaurants, setAvailableRestaurants] = useState<Restaurant[]>([]);

    useEffect(() => {
        const fetchAvailableRestaurants = async () => {
            try {
                const res = await fetch(`${API_URL}/api/restaurants/available-for-booking-staff`);
                const data = await res.json();
                setAvailableRestaurants(data);
            } catch (err) {
                console.error("❌ [UserManagement] Lỗi lấy danh sách nhà hàng:", err);
            }
        };

        if (userForm.role === 'Booking Staff') {
            fetchAvailableRestaurants();
        }
    }, [userForm.role, showUserForm]);
    //Booking Staff

    // API Functions
    const getAllUsers = async () => {
        try {
            setIsLoading(true);

            const response = await fetch(`${API_URL}/api/user/admin/all-users`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });


            if (!response.ok) {
                const errorData = await response.json();
                console.error('❌ [UserManagement] Failed to fetch users:', errorData);
                throw new Error(errorData.message || 'Failed to fetch users');
            }

            const data = await response.json();

            setUsers(data);
        } catch (error) {
            console.error('❌ [UserManagement] Error fetching users:', error);
            Alert.alert('Lỗi', 'Không thể tải danh sách người dùng');
        } finally {
            setIsLoading(false);
        }
    };

    const createUser = async (userData: UserForm) => {
        try {
            setIsLoading(true);

            const requestBody = {
                username: userData.username,
                email: userData.email,
                phone: userData.phone,
                role: userData.role,
                password: userData.password,
                placeDefault: userData.placeDefault || userData.role,
                ...(userData.role === 'Booking Staff' && { restaurantId: userData.restaurantId })
            };


            const response = await fetch(`${API_URL}/api/user/admin/create-user`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(requestBody),
            });


            const responseData = await response.json();

            if (!response.ok) {
                console.error('❌ [UserManagement] Failed to create user:', responseData);
                throw new Error(responseData.message || 'Failed to create user');
            }


            // Refresh user list
            await getAllUsers();

            Alert.alert('Thành công', 'Đã tạo tài khoản thành công');
            return responseData.user;
        } catch (error: any) {
            console.error('❌ [UserManagement] Error creating user:', error);
            Alert.alert('Lỗi', error.message || 'Không thể tạo tài khoản');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const updateUser = async (userId: string, userData: Partial<UserForm>) => {
        try {
            setIsLoading(true);

            const requestBody = {
                username: userData.username,
                email: userData.email,
                phone: userData.phone,
                role: userData.role,
                ...(userData.password && userData.password.trim() !== '' && { password: userData.password }),
            };


            const response = await fetch(`${API_URL}/api/user/admin/update-user/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(requestBody),
            });


            const responseData = await response.json();

            if (!response.ok) {
                console.error('❌ [UserManagement] Failed to update user:', responseData);
                throw new Error(responseData.message || 'Failed to update user');
            }


            // Refresh user list
            await getAllUsers();

            Alert.alert('Thành công', 'Đã cập nhật tài khoản thành công');
            return responseData.user;
        } catch (error: any) {
            console.error('❌ [UserManagement] Error updating user:', error);
            Alert.alert('Lỗi', error.message || 'Không thể cập nhật tài khoản');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const deleteUser = async (userId: string) => {
        try {
            setIsLoading(true);

            const response = await fetch(`${API_URL}/api/user/admin/delete-user/${userId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${token}`,
                },
            });


            const responseData = await response.json();

            if (!response.ok) {
                console.error('❌ [UserManagement] Failed to delete user:', responseData);
                throw new Error(responseData.message || 'Failed to delete user');
            }


            // Refresh user list
            await getAllUsers();

            Alert.alert('Thành công', 'Đã xóa tài khoản thành công');
            return responseData.deletedUser;
        } catch (error: any) {
            console.error('❌ [UserManagement] Error deleting user:', error);
            Alert.alert('Lỗi', error.message || 'Không thể xóa tài khoản');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const toggleUserStatus = async (userId: string) => {
        try {
            setIsLoading(true);

            const response = await fetch(`${API_URL}/api/user/admin/toggle-status/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${token}`,
                },
            });


            const responseData = await response.json();

            if (!response.ok) {
                console.error('❌ [UserManagement] Failed to toggle user status:', responseData);
                throw new Error(responseData.message || 'Failed to toggle user status');
            }


            setUsers(prevUsers =>
                prevUsers.map(user =>
                    user._id === userId
                        ? { ...user, isActive: responseData.user.isActive }
                        : user
                )
            );

            Alert.alert('Thành công', responseData.message);
            return responseData.user;
        } catch (error: any) {
            console.error('❌ [UserManagement] Error toggling user status:', error);
            Alert.alert('Lỗi', error.message || 'Không thể thay đổi trạng thái tài khoản');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    const getUserActivity = async (userId: string) => {
        try {
            setIsLoading(true);

            const response = await fetch(`${API_URL}/api/user/admin/user-activity/${userId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
            });


            const responseData = await response.json();

            if (!response.ok) {
                console.error('❌ [UserManagement] Failed to fetch user activity:', responseData);
                throw new Error(responseData.message || 'Failed to fetch user activity');
            }

            setUserActivities(responseData.activities);
            return responseData.activities;
        } catch (error) {
            console.error('❌ [UserManagement] Error fetching user activity:', error);
            Alert.alert('Lỗi', 'Không thể tải hoạt động người dùng');
            throw error;
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        getAllUsers();
    }, []);

    const filteredUsers = users.filter(user => {
        const username = user.username || '';
        const email = user.email || '';
        const phone = user.phone || '';

        const matchesSearch =
            username.toLowerCase().includes(searchQuery.toLowerCase()) ||
            email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            phone.includes(searchQuery);

        const matchesRole = selectedRole === 'All' || user.role === selectedRole;

        return matchesSearch && matchesRole;
    });



    const handleToggleUserStatus = (userId: string) => {
        Alert.alert(
            'Xác nhận',
            'Bạn có chắc chắn muốn thay đổi trạng thái tài khoản này?',
            [
                {
                    text: 'Hủy',
                    style: 'cancel',
                    onPress: () => console.log('[UserManagement] User cancelled status toggle')
                },
                {
                    text: 'Xác nhận',
                    onPress: () => {
                        console.log('[UserManagement] User confirmed status toggle');
                        toggleUserStatus(userId);
                    }
                }
            ]
        );
    };

    const handleViewUserDetail = (user: User) => {
        setSelectedUser(user);
        setShowUserDetail(true);
    };

    const handleAddUser = () => {
        setIsEditMode(false);
        setUserForm({
            username: '',
            email: '',
            phone: '',
            role: 'Booking Staff',
            password: '',
            confirmPassword: '',
            placeDefault: '',
        });
        setShowUserForm(true);
    };

    const handleEditUser = (user: User) => {

        if (user.role === 'Customer') {
            Alert.alert('Thông báo', 'Không thể chỉnh sửa tài khoản khách hàng');
            return;
        }

        setIsEditMode(true);
        setSelectedUser(user);
        setUserForm({
            username: user.username,
            email: user.email,
            phone: user.phone,
            role: user.role as 'Super Admin' | 'Booking Staff',
            password: '',
            confirmPassword: '',
            placeDefault: user.placeDefault,
        });
        setShowUserForm(true);
    };

    const handleDeleteUser = (user: User) => {

        if (user.role === 'Customer') {
            Alert.alert('Thông báo', 'Không thể xóa tài khoản khách hàng');
            return;
        }

        Alert.alert(
            'Xác nhận xóa',
            `Bạn có chắc chắn muốn xóa tài khoản "${user.username}"?`,
            [
                {
                    text: 'Hủy',
                    style: 'cancel',
                    onPress: () => console.log('[UserManagement] User cancelled delete')
                },
                {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: () => {
                        console.log('[UserManagement] User confirmed delete');
                        deleteUser(user._id);
                    }
                }
            ]
        );
    };

    const validateForm = () => {

        if (!userForm.username.trim()) {
            Alert.alert('Lỗi', 'Vui lòng nhập họ tên');
            return false;
        }
        if (!userForm.email.trim()) {
            Alert.alert('Lỗi', 'Vui lòng nhập email');
            return false;
        }
        if (!userForm.email.includes('@')) {
            Alert.alert('Lỗi', 'Email không hợp lệ');
            return false;
        }
        if (!userForm.phone.trim()) {
            Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại');
            return false;
        }
        if (!/^[0-9]{10,11}$/.test(userForm.phone)) {
            Alert.alert('Lỗi', 'Số điện thoại không hợp lệ');
            return false;
        }

        // Check for duplicate email/phone
        const existingUser = users.find(user =>
            (user.email === userForm.email || user.phone === userForm.phone) &&
            (!isEditMode || user._id !== selectedUser?._id)
        );
        if (existingUser) {
            Alert.alert('Lỗi', 'Email hoặc số điện thoại đã được sử dụng');
            return false;
        }

        if (!isEditMode) {
            if (!userForm.password.trim()) {
                Alert.alert('Lỗi', 'Vui lòng nhập mật khẩu');
                return false;
            }
            if (userForm.password.length < 6) {
                Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 6 ký tự');
                return false;
            }
            if (userForm.password !== userForm.confirmPassword) {
                Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
                return false;
            }
        } else if (userForm.password && userForm.password !== userForm.confirmPassword) {
            Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
            return false;
        }

        return true;
    };

    const handleSubmitForm = async () => {

        if (!validateForm()) {
            return;
        }

        try {
            if (isEditMode && selectedUser) {
                await updateUser(selectedUser._id, userForm);
            } else {
                await createUser(userForm);
            }

            setShowUserForm(false);
        } catch (error) {
            console.error('❌ [UserManagement] Form submission failed:', error);
            // Error handling is done in the API functions
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await getAllUsers();
        } catch (error) {
            console.error('❌ [UserManagement] Failed to refresh user list:', error);
        } finally {
            setRefreshing(false);
        }
    };

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'Super Admin': return '#ff6b6b';
            case 'Booking Staff': return '#ffA726';
            case 'Customer': return '#3971b8';
            default: return '#95a5a6';
        }
    };

    const getRoleBadge = (role: string) => (
        <View style={[styles.roleBadge, { backgroundColor: getRoleColor(role) }]}>
            <Text style={styles.roleText}>{role}</Text>
        </View>
    );

    const UserCard = ({ user }: { user: User }) => (
        <View style={styles.userCard}>
            <View style={styles.userHeader}>
                <View style={styles.userAvatar}>
                    <Text style={styles.avatarText}>
                        {(user.username ? user.username.split(' ').map((n: string) => n[0]).join('') : 'U')
                            .toUpperCase()}
                    </Text>
                </View>
                <View style={styles.userInfo}>
                    <Text style={styles.userName}>{user.username}</Text>
                    <Text style={styles.userEmail}>{user.email}</Text>
                    <Text style={styles.userPhone}>{user.phone}</Text>
                    <Text style={styles.userRole}>{getRoleBadge(user.role)}</Text>
                </View>
                <View style={styles.userActions}>
                    <Switch
                        value={user.isActive}
                        onValueChange={() => handleToggleUserStatus(user._id)}
                        trackColor={{ false: '#e0e0e0', true: '#4CAF50' }}
                        thumbColor={user.isActive ? '#ffffff' : '#f4f3f4'}
                    />
                </View>
            </View>

            <View style={styles.userStats}>
                {/* <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{user.logins}</Text>
                    <Text style={styles.statLabel}>Lần đăng nhập</Text>
                </View>
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{user.reviews}</Text>
                    <Text style={styles.statLabel}>Đánh giá</Text>
                </View>
                <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Hoạt động cuối:</Text>
                    <Text style={styles.statTime}>
                        {user.lastActivity ? new Date(user.lastActivity).toLocaleString('vi-VN') : 'Chưa có'}
                    </Text>
                </View> */}
            </View>

            <View style={styles.cardActions}>
                <TouchableOpacity
                    style={[styles.actionButton, styles.detailButton]}
                    onPress={() => handleViewUserDetail(user)}
                >
                    <Icon name="info" size={16} color="#ffffff" />
                    <Text style={styles.actionButtonText}>Chi tiết</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDeleteUser(user)}
                >
                    <Icon name="trash" size={16} color="#ffffff" />
                    <Text style={styles.actionButtonText}>Xóa</Text>
                </TouchableOpacity>

                {user.role !== 'Customer' && (
                    <>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.editButton]}
                            onPress={() => handleEditUser(user)}
                        >
                            <Icon name="edit" size={16} color="#ffffff" />
                            <Text style={styles.actionButtonText}>Sửa</Text>
                        </TouchableOpacity>


                    </>
                )}
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Loading Overlay */}
            {isLoading && (
                <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#3971b8" />
                    <Text style={styles.loadingText}>Đang xử lý...</Text>
                </View>
            )}

            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Text style={styles.headerTitle}>Quản lý người dùng</Text>
                    <Text style={styles.headerSubtitle}>
                        Tổng cộng: {filteredUsers.length} người dùng
                    </Text>
                </View>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={handleAddUser}
                >
                    <Icon name="plus" size={16} color="#ffffff" />
                    <Text style={styles.addButtonText}>Thêm</Text>
                </TouchableOpacity>
            </View>

            {/* Search and Filter */}
            <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                    <Icon name="search" size={20} color="#666" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Tìm kiếm theo tên, email, số điện thoại..."
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterContainer}
            >
                {roles.map(role => (
                    <TouchableOpacity
                        key={role}
                        style={[
                            styles.filterButton,
                            selectedRole === role && styles.filterButtonActive
                        ]}
                        onPress={() => setSelectedRole(role)}
                    >
                        <Text style={[
                            styles.filterButtonText,
                            selectedRole === role && styles.filterButtonTextActive
                        ]}>
                            {role === 'All' ? 'Tất cả' : role}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* User List */}
            <FlatList
                data={filteredUsers}
                keyExtractor={item => item._id}
                renderItem={({ item }) => <UserCard user={item} />}
                contentContainerStyle={styles.listContainer}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                showsVerticalScrollIndicator={false}
            />

            {/* Add/Edit User Form Modal */}
            <Modal
                visible={showUserForm}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowUserForm(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {isEditMode ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản mới'}
                            </Text>
                            <TouchableOpacity onPress={() => setShowUserForm(false)}>
                                <Icon name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalContent}>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Họ tên *</Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Nhập họ tên"
                                    value={userForm.username}
                                    onChangeText={(text) => setUserForm({ ...userForm, username: text })}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Email *</Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Nhập email"
                                    value={userForm.email}
                                    onChangeText={(text) => setUserForm({ ...userForm, email: text })}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Số điện thoại *</Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Nhập số điện thoại"
                                    value={userForm.phone}
                                    onChangeText={(text) => setUserForm({ ...userForm, phone: text })}
                                    keyboardType="phone-pad"
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Vai trò *</Text>
                                <View style={styles.roleSelector}>
                                    {addableRoles.map(role => (
                                        <TouchableOpacity
                                            key={role}
                                            style={[
                                                styles.roleOption,
                                                userForm.role === role && styles.roleOptionActive
                                            ]}
                                            onPress={() => setUserForm({ ...userForm, role: role as "Super Admin" | "Booking Staff" })}
                                        >
                                            <Text style={[
                                                styles.roleOptionText,
                                                userForm.role === role && styles.roleOptionTextActive
                                            ]}>
                                                {role}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                            {userForm.role === 'Booking Staff' && (
                                <View style={styles.formGroup}>
                                    <Text style={styles.formLabel}>Cửa hàng *</Text>
                                    <View style={styles.formInput}>
                                        <Picker
                                            selectedValue={userForm.restaurantId}
                                            onValueChange={(value: any) => setUserForm({ ...userForm, restaurantId: value })}
                                            style={styles.picker}
                                        >
                                            <Picker.Item label="-- Chọn nhà hàng --" value="" />
                                            {availableRestaurants.map((restaurant) => (
                                                <Picker.Item
                                                    key={restaurant._id}
                                                    label={restaurant.name}
                                                    value={restaurant._id}
                                                />
                                            ))}
                                        </Picker>
                                    </View>
                                </View>
                            )}

                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>
                                    {isEditMode ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu *'}
                                </Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Nhập mật khẩu"
                                    value={userForm.password}
                                    onChangeText={(text) => setUserForm({ ...userForm, password: text })}
                                    secureTextEntry
                                />
                            </View>
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>
                                    {isEditMode ? 'Xác nhận mật khẩu mới' : 'Xác nhận mật khẩu *'}
                                </Text>
                                <TextInput
                                    style={styles.formInput}
                                    placeholder="Nhập lại mật khẩu"
                                    value={userForm.confirmPassword}
                                    onChangeText={(text) => setUserForm({ ...userForm, confirmPassword: text })}
                                    secureTextEntry
                                />
                            </View>

                            <View style={styles.formActions}>
                                <TouchableOpacity
                                    style={[styles.formButton, styles.cancelButton]}
                                    onPress={() => setShowUserForm(false)}
                                >
                                    <Text style={styles.cancelButtonText}>Hủy</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.formButton, styles.submitButton]}
                                    onPress={handleSubmitForm}
                                >
                                    <Text style={styles.submitButtonText}>
                                        {isEditMode ? 'Cập nhật' : 'Thêm mới'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* User Detail Modal */}
            <Modal
                visible={showUserDetail}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowUserDetail(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Chi tiết người dùng</Text>
                            <TouchableOpacity onPress={() => setShowUserDetail(false)}>
                                <Icon name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>

                        {selectedUser && (
                            <ScrollView style={styles.modalContent}>
                                <View style={styles.detailSection}>
                                    <Text style={styles.detailLabel}>Thông tin cơ bản</Text>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Họ tên:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.username}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Email:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.email}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Số điện thoại:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.phone}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Vai trò:</Text>
                                        {getRoleBadge(selectedUser.role)}
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Trạng thái:</Text>
                                        <Text style={[
                                            styles.detailValue,
                                            { color: selectedUser.isActive ? '#4CAF50' : '#ff6b6b' }
                                        ]}>
                                            {selectedUser.isActive ? 'Hoạt động' : 'Bị khóa'}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.detailSection}>
                                    <Text style={styles.detailLabel}>Thống kê hoạt động</Text>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Số bình luận:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.logins}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Số đánh giá:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.reviews}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Ngày tạo tài khoản:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.createdAt}</Text>
                                    </View>
                                    <View style={styles.detailItem}>
                                        <Text style={styles.detailKey}>Hoạt động cuối:</Text>
                                        <Text style={styles.detailValue}>{selectedUser.lastActivity}</Text>
                                    </View>
                                </View>
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

            {/* Activity Log Modal */}
            <Modal
                visible={showActivityLog}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowActivityLog(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                Hoạt động của {selectedUser?.username}
                            </Text>
                            <TouchableOpacity onPress={() => setShowActivityLog(false)}>
                                <Icon name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={userActivities}
                            keyExtractor={item => item.id.toString()}
                            renderItem={({ item }) => (
                                <View style={styles.activityItem}>
                                    <View style={styles.activityIcon}>
                                        <Icon name="heartbeat" size={16} color="#3971b8" />
                                    </View>
                                    <View style={styles.activityContent}>
                                        <Text style={styles.activityAction}>{item.action}</Text>
                                        <Text style={styles.activityTime}>{item.time}</Text>
                                        <Text style={styles.activityIp}>IP: {item.ip}</Text>
                                    </View>
                                </View>
                            )}
                            style={styles.activityList}
                        />
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },
    header: {
        backgroundColor: '#fbfcee',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerLeft: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 4,
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#7f8c8d',
    },
    addButton: {
        backgroundColor: '#4CAF50',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
    },
    addButtonText: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '500',
        marginLeft: 8,
    },
    searchContainer: {
        backgroundColor: '#ffffff',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    searchInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 10,
    },
    searchInput: {
        flex: 1,
        marginLeft: 12,
        fontSize: 12,
        color: '#3971b8',
    },
    filterContainer: {
        backgroundColor: '#ffffff',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    filterButton: {
        height: 40,
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#ecf0f1',
        marginRight: 12,
        marginBottom: 35,
    },
    filterButtonActive: {
        backgroundColor: '#3971b8',
    },
    filterButtonText: {
        fontSize: 14,
        color: '#7f8c8d',
        fontWeight: '500',
    },
    filterButtonTextActive: {
        color: '#ffffff',
    },
    listContainer: {
        padding: 16,
    },
    userCard: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    userHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    userAvatar: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#3971b8',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    avatarText: {
        color: '#ffffff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 4,
    },
    userEmail: {
        fontSize: 14,
        color: '#7f8c8d',
        marginBottom: 2,
    },
    userPhone: {
        fontSize: 14,
        color: '#7f8c8d',
    },

    userRole: {
        fontSize: 12,
    },
    userActions: {
        alignItems: 'flex-end',
    },
    roleBadge: {
        height: 27,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 12,
        marginBottom: 8,
    },
    roleText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    userStats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#ecf0f1',
    },
    statItem: {
        alignItems: 'center',
        flex: 1,
    },
    statNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: '#7f8c8d',
        textAlign: 'center',
    },
    statTime: {
        fontSize: 11,
        color: '#95a5a6',
        textAlign: 'center',
        marginTop: 2,
    },
    cardActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 8,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        minWidth: '22%',
        justifyContent: 'center',
    },
    detailButton: {
        backgroundColor: '#3971b8',
    },
    activityButton: {
        backgroundColor: '#4CAF50',
    },
    editButton: {
        backgroundColor: '#f7c844',
    },
    deleteButton: {
        backgroundColor: '#ff6b6b',
    },
    actionButtonText: {
        color: '#ffffff',
        fontSize: 12,
        fontWeight: '500',
        marginLeft: 4,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContainer: {
        backgroundColor: '#ffffff',
        borderRadius: 16,
        margin: 20,
        maxHeight: '100%',
        width: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3971b8',
    },
    modalContent: {
        padding: 20,
    },
    formGroup: {
        marginBottom: 10,
    },
    formLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: '#3971b8',
        marginBottom: 8,
    },
    formInput: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 14,
        color: '#3971b8',
        backgroundColor: '#f8f9fa',
    },
    roleSelector: {
        flexDirection: 'row',
        gap: 12,
    },
    roleOption: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        backgroundColor: '#f8f9fa',
        alignItems: 'center',
    },
    roleOptionActive: {
        backgroundColor: '#3971b8',
        borderColor: '#3971b8',
    },
    roleOptionText: {
        fontSize: 14,
        color: '#7f8c8d',
        fontWeight: '500',
    },
    roleOptionTextActive: {
        color: '#ffffff',
    },
    formActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
        gap: 12,
    },
    formButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#ecf0f1',
    },
    submitButton: {
        backgroundColor: '#3971b8',
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#7f8c8d',
    },
    submitButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#ffffff',
    },
    detailSection: {
        marginBottom: 24,
    },
    detailLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#3971b8',
        marginBottom: 12,
    },
    detailItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f8f9fa',
    },
    detailKey: {
        fontSize: 14,
        color: '#7f8c8d',
        fontWeight: '500',
    },
    detailValue: {
        fontSize: 14,
        color: '#3971b8',
        fontWeight: '500',
    },
    activityList: {
        maxHeight: 400,
    },
    activityItem: {
        flexDirection: 'row',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f8f9fa',
    },
    activityIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#ecf0f1',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    activityContent: {
        flex: 1,
    },
    activityAction: {
        fontSize: 14,
        fontWeight: '500',
        color: '#3971b8',
        marginBottom: 4,
    },
    activityTime: {
        fontSize: 12,
        color: '#7f8c8d',
        marginBottom: 2,
    },
    activityIp: {
        fontSize: 11,
        color: '#95a5a6',
    },

    //add
    loadingOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 999,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#3971b8',
        fontWeight: '500',
    },

    picker: {
        color: '#3971b8',
        height: 50,
        width: '100%',
    },
});

export default UserManagement;