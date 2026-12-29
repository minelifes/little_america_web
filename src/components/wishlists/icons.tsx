import type { ReactNode } from "react";

interface IconProps {
  size?: number;
  color?: string;
}

const make = (content: ReactNode, width = 1.6) =>
  function Icon({ size = 20, color = "currentColor" }: IconProps) {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0, display: "block" }}
      >
        {content}
      </svg>
    );
  };

const mark = "M6 3h12a1.5 1.5 0 0 1 1.5 1.5V21L12 16.5 4.5 21V4.5A1.5 1.5 0 0 1 6 3z";

export const BookmarkIcon = make(<path d={mark} />);
export const BookmarkAddIcon = make(<><path d={mark} /><path d="M12 6.500v6M9 9.500h6" /></>);
export const BookmarkAddedIcon = make(<><path d={mark} fill="#F5146B" stroke="#F5146B" /><path d="M9 9.500l2.200 2.200L15 7.800" stroke="#ffffff" /></>);
export const PlusIcon = make(<path d="M12 5v14M5 12h14" />);
export const CheckIcon = make(<path d="M5 12.500l4.500 4.500L19 7.500" />, 2.4);
export const CrossIcon = make(<path d="M6 6l12 12M18 6L6 18" />);
export const MoreIcon = make(<path d="M5 12h.01M12 12h.01M19 12h.01" />, 3);
export const ShareIcon = make(<path d="M12 15V3.500M8 7l4-3.500L16 7M7 11H5.500A1.500 1.500 0 0 0 4 12.500v6A2.500 2.500 0 0 0 6.500 21h11a2.500 2.500 0 0 0 2.500-2.500v-6a1.500 1.500 0 0 0-1.500-1.500H17" />);
export const EditIcon = make(<path d="M4 20l1-4L16.500 4.500a2.100 2.100 0 0 1 3 3L8 19l-4 1z" />);
export const BellIcon = make(<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15zM10 21h4" />);
export const LinkIcon = make(<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200" />);
export const CopyIcon = make(<><rect x="8.500" y="8.500" width="12" height="12" rx="3" /><path d="M15.500 5.500a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" /></>);
export const EyeOffIcon = make(
  <path d="M4 4l16 16M9.900 5.700A9.500 9.500 0 0 1 12 5.500c5 0 8.300 4 9.500 6.500a13 13 0 0 1-2.700 3.600M6.300 7.700A13 13 0 0 0 2.500 12c1.200 2.500 4.500 6.500 9.500 6.500 1.500 0 2.900-.4 4.100-1M10 10.200a2.800 2.800 0 0 0 3.900 3.900" />,
);
const heart = "M12 20.5C5.500 16.300 2.500 12.800 2.500 8.900A5 5 0 0 1 12 6.600a5 5 0 0 1 9.500 2.300c0 3.900-3 7.400-9.500 11.600z";
export const HeartOutlineIcon = make(<path d={heart} />);
export function HeartIcon({ size = 13 }: IconProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="#F5146B" style={{ flexShrink: 0, display: "block" }}>
      <path d={heart} />
    </svg>
  );
}
