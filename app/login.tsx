import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Button, StyleSheet, Text, TextInput, View } from 'react-native';

const LOGIN_MUTATION = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      accessToken
      refreshToken
    }
  }
`;

export default function LoginScreen() {
    const router = useRouter();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [login, { loading }] = useMutation(LOGIN_MUTATION);
    console.log("===================");
    const handleLogin = async () => {
        try {
            console.log("data ------------> ", username, password, loading);
            const { data } = await login({ variables: { username, password } });
            console.log("data -> ", data);
            if (data?.login?.accessToken) {
                await AsyncStorage.setItem('accessToken', data.login.accessToken);
                await AsyncStorage.setItem('refreshToken', data.login.refreshToken);

                router.replace('/(tabs)');
            } else {
                Alert.alert('Xato', 'Login maʼlumotlari noto‘g‘ri');
            }
        } catch (err: any) {
            Alert.alert('Xatolik', err.message || 'Tarmoq xatosi');
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Tizimga kirish</Text>
            <TextInput
                style={styles.input}
                placeholder="Username"
                autoCapitalize="none"
                value={username}
                onChangeText={setUsername}
            />
            <TextInput
                style={styles.input}
                placeholder="Parol"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />
            <Button title={loading ? 'Kirilmoqda...' : 'Kirish'} onPress={handleLogin} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        marginBottom: 20,
        textAlign: 'center',
        fontWeight: '600',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 10,
        padding: 10,
        marginBottom: 15,
    },
});
