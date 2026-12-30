import type { ImgHTMLAttributes } from 'react';

export default function AppLogoIcon(
    props: ImgHTMLAttributes<HTMLImageElement>,
) {
    return (
        <img
            loading="lazy"
            {...props}
            src="/logo.png"
            alt="We Can Driving School"
        />
    );
}
