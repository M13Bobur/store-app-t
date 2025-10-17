import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useRef } from 'react';
import { Button, Pressable, StyleSheet, Text, View } from 'react-native';

interface BarcodeScannerProps {
  onScan: (data: string, type: string) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  if (!permission) return <View />;
  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={{ textAlign: 'center', marginBottom: 10 }}>
          Kamera ruxsatini berish kerak
        </Text>
        <Button title="Ruxsat berish" onPress={requestPermission} />
      </View>
    );
  }

  return (
    <Pressable style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFillObject}
        autofocus="on"
        zoom={0.2}
        onBarcodeScanned={({ data, type }) => onScan(data, type)}
        barcodeScannerSettings={{
          barcodeTypes: ["qr", "ean13", "code128"],
        }}
      />
      <View style={styles.closeButton}>
        <Button title="Yopish" onPress={onClose} color="#fff" />
      </View>
      <Text style={styles.focusText}>Fokuslash uchun shtrix-kodga bosing</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 12,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
  },
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 8,
  },
  
  focusText: {
    position: 'absolute',
    bottom: 10,
    width: '100%',
    textAlign: 'center',
    color: 'white',
    backgroundColor: 'rgba(0,0,0,0.4)',
    padding: 5,
  }
});