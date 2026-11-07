import React from 'react';
import Navbar from '../../components/Navbar/Navbar';
import './Home.css';
import Hero from '../../components/Hero/Hero';
import Otherpar from '../../components/Otherpar/Otherpar';
import StickyCartBar from '../../components/StickyCartBar/StickyCartBar';

export default function Home() {
  return (
    <div className="home">
      <Navbar />
      <Hero />
      <StickyCartBar />
      <Otherpar />
    </div>
  );
}