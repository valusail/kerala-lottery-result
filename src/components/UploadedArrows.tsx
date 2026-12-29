import { Path, Svg } from 'react-native-svg';
import type { SvgProps } from 'react-native-svg';

/**
 * Arrow assets supplied with the Figma reference.
 * The source SVG files are kept in assets/images/uploaded-arrow-*.svg.
 */
export function UploadedDownArrow({ width = 14, height = 14, ...props }: SvgProps) {
  return (
    <Svg {...props} width={width} height={height} viewBox="0 0 14 14">
      <Path
        d="M10.5 4.95825L7 8.45825L3.5 4.95825"
        fill="none"
        stroke="#333333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function UploadedRightArrow({ width = 16, height = 16, ...props }: SvgProps) {
  return (
    <Svg {...props} width={width} height={height} viewBox="0 0 16 16">
      <Path
        d="M5.66651 4L9.66651 8L5.66651 12"
        fill="none"
        stroke="#5E6662"
        strokeWidth={1.14286}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
