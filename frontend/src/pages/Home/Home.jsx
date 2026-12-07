import React from 'react';
import Navbar from '../../components/Navbar/Navbar';
import Hero from '../../components/Hero/Hero';
import LocationModal from '../../components/LocationModal/LocationModal';
import StickyCartBar from '../../components/StickyCartBar/StickyCartBar';
import { useStoreData } from '../../hooks/useStoreData';
import './Home.css';

export default function Home() {
  const { settings } = useStoreData();

  return (
    <div className="home">
      <Navbar />

      {settings && settings.isAcceptingOrders === false && (
        <div className="home-closed-banner">
          <strong>Store Currently Closed:</strong>{' '}
          <span>
            {settings.closedMessage ||
              'Online ordering is paused right now. Please check back soon.'}
          </span>
        </div>
      )}

      <Hero />
      <StickyCartBar />
      <LocationModal />
    </div>
  );
}
