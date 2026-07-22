import { LandingPage } from '@/components/landing/LandingPage';

export default function Page() {
  return (
    <>
      <h1
        style={{
          color: '#8c3a20',
          fontSize: '2rem',
          margin: '1rem 0',
          fontFamily: 'Georgia, serif',
          position: 'relative',
          zIndex: 10,
        }}
      >
        THOS GroupOrder Test
      </h1>
      <LandingPage />
    </>
  );
}
