import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../../context/ThemeContext.jsx';
import { prefersReducedMotion } from '../../utils/motion.js';

/**
 * Interactive 3D WebGL statutory knowledge kernel.
 * Updates material palette in place on theme change without recreating the WebGL context.
 */
export const ThreeSpatialHero = () => {
  const { isDark } = useTheme();
  const mountRef = useRef(null);
  const materialsRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 6;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    const icosahedronGeometry = new THREE.IcosahedronGeometry(2.05, 1);
    const wireframeMaterial = new THREE.MeshBasicMaterial({
      color: isDark ? 0x38bdf8 : 0x1d4ed8,
      wireframe: true,
      transparent: true,
      opacity: isDark ? 0.34 : 0.24
    });
    const wireframeMesh = new THREE.Mesh(icosahedronGeometry, wireframeMaterial);
    group.add(wireframeMesh);

    const pointsMaterial = new THREE.PointsMaterial({
      color: isDark ? 0x22d3ee : 0x0284c7,
      size: 0.075,
      transparent: true,
      opacity: isDark ? 0.9 : 0.78
    });
    const pointsMesh = new THREE.Points(icosahedronGeometry, pointsMaterial);
    group.add(pointsMesh);

    const innerGeometry = new THREE.OctahedronGeometry(1.15, 0);
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: isDark ? 0x3b82f6 : 0x1e40af,
      wireframe: true,
      transparent: true,
      opacity: isDark ? 0.58 : 0.42
    });
    const innerMesh = new THREE.Mesh(innerGeometry, innerMaterial);
    group.add(innerMesh);

    const ringGeometry = new THREE.RingGeometry(2.45, 2.49, 48);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: isDark ? 0x22d3ee : 0x2563eb,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isDark ? 0.22 : 0.16
    });
    const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh.rotation.x = Math.PI / 3;
    group.add(ringMesh);

    materialsRef.current = {
      wireframeMaterial,
      pointsMaterial,
      innerMaterial,
      ringMaterial
    };

    let targetRotationX = 0;
    let targetRotationY = 0;

    const handlePointerMove = (event) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      targetRotationY = x * 1.4;
      targetRotationX = y * 1.4;
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || 400;
      const newHeight = container.clientHeight || 360;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);
    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
    }

    let animationFrameId = null;
    const clock = new THREE.Clock();
    const isReduced = prefersReducedMotion();

    const renderFrame = () => {
      const elapsedTime = clock.getElapsedTime();

      if (!isReduced) {
        wireframeMesh.rotation.y = elapsedTime * 0.08;
        wireframeMesh.rotation.x = elapsedTime * 0.05;
        pointsMesh.rotation.y = elapsedTime * 0.08;
        pointsMesh.rotation.x = elapsedTime * 0.05;
        innerMesh.rotation.y = -elapsedTime * 0.14;
        innerMesh.rotation.z = elapsedTime * 0.09;
        ringMesh.rotation.z = elapsedTime * 0.04;

        group.rotation.x += (targetRotationX - group.rotation.x) * 0.05;
        group.rotation.y += (targetRotationY - group.rotation.y) * 0.05;
      }

      renderer.render(scene, camera);

      if (!isReduced) {
        animationFrameId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      materialsRef.current = null;
      renderer.dispose();
      icosahedronGeometry.dispose();
      innerGeometry.dispose();
      ringGeometry.dispose();
      wireframeMaterial.dispose();
      pointsMaterial.dispose();
      innerMaterial.dispose();
      ringMaterial.dispose();
    };
  }, []);

  // Update Three.js palette smoothly when theme switches without destroying the context
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats) return;
    mats.wireframeMaterial.color.setHex(isDark ? 0x38bdf8 : 0x1d4ed8);
    mats.wireframeMaterial.opacity = isDark ? 0.34 : 0.24;
    mats.pointsMaterial.color.setHex(isDark ? 0x22d3ee : 0x0284c7);
    mats.pointsMaterial.opacity = isDark ? 0.9 : 0.78;
    mats.innerMaterial.color.setHex(isDark ? 0x3b82f6 : 0x1e40af);
    mats.innerMaterial.opacity = isDark ? 0.58 : 0.42;
    mats.ringMaterial.color.setHex(isDark ? 0x22d3ee : 0x2563eb);
    mats.ringMaterial.opacity = isDark ? 0.22 : 0.16;
  }, [isDark]);

  return (
    <div
      ref={mountRef}
      aria-label="Interactive 3D statutory knowledge polyhedron"
      className="w-full h-full pointer-events-auto cursor-grab active:cursor-grabbing relative flex items-center justify-center select-none"
      style={{ touchAction: 'none' }}
    />
  );
};
