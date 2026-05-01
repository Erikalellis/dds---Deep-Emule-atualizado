import { requireNativeComponent, ViewProps } from 'react-native';

interface LibretroViewProps extends ViewProps {}

const LibretroViewNative = requireNativeComponent<LibretroViewProps>('LibretroView');

export const LibretroView = (props: LibretroViewProps) => {
  return <LibretroViewNative {...props} />;
};
