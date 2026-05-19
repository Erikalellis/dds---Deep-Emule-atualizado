import React from 'react';
import { View, Text } from 'react-native';

const MockIcon = ({ name, size = 24, color = 'red' }) => (
  <View style={{ width: size, height: size, backgroundColor: color + '33', justifyContent: 'center', alignItems: 'center' }}>
    <Text style={{ color, fontSize: size / 2 }}>{name ? name[0].toUpperCase() : '?'}</Text>
  </View>
);

const createIconSet = () => {
  const Icon = (props) => <MockIcon {...props} />;
  Icon.Button = (props) => <MockIcon {...props} />;
  Icon.getImageSource = () => Promise.resolve({ uri: '' });
  Icon.getImageSourceSync = () => ({ uri: '' });
  Icon.loadFont = () => Promise.resolve();
  Icon.hasIcon = () => true;
  return Icon;
};

export default createIconSet;
export { createIconSet };
