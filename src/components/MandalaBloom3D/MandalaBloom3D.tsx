import type {
  ImageSourcePropType,
} from 'react-native';

import {
  BloomMandalaAnimation,
} from '../BloomMandalaAnimation';


type Props = {
  artworkSource:
    ImageSourcePropType;

  artworkTintColor?:
    string;

  size?:
    number;

  accentColor?:
    string;

  petalColors?: string[];

  autoPlay?:
    boolean;
};


export function MandalaBloom3D({
  artworkSource,
  artworkTintColor,
  size = 350,
  accentColor =
    '#18B7AA',
  petalColors,
  autoPlay = true,
}: Props) {
  return (
    <BloomMandalaAnimation
      artworkSource={
        artworkSource
      }

      artworkTintColor={
        artworkTintColor
      }

      size={
        size
      }

      accentColor={
        accentColor
      }

      petalColors={
        petalColors
      }

      autoPlay={
        autoPlay
      }
    />
  );
}
