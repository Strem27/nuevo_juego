/**
 * Primitivas de dibujo isométrico 2.5D para la estación espacial Nexus-7.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  function gridToIso(gx, gy, metrics) {
    return {
      x: metrics.originX + (gx - gy) * (metrics.tileW * 0.5),
      y: metrics.originY + (gx + gy) * (metrics.tileH * 0.5)
    };
  }

  function computeMetrics(width, height, cols, rows, hasCells) {
    const usableH = hasCells ? height * (width < 460 ? 0.7 : 0.76) : height * 0.88;
    const usableW = width * 0.92;
    const spanX = (cols + rows) * 0.5;
    const spanY = (cols + rows) * 0.26 + 1.4;
    const minTile = width < 480 ? 18 : 30;
    const tileW = Math.max(minTile, Math.min(78, Math.min(usableW / spanX, usableH / (spanY * 1.92))));
    const tileH = tileW * 0.52;

    const totalW = (cols + rows) * (tileW * 0.5);
    const totalH = (cols + rows) * (tileH * 0.5);
    const minIsoX = -rows * (tileW * 0.5);

    const originX = (width - totalW) * 0.5 - minIsoX;
    const availH = hasCells ? height * (width < 460 ? 0.72 : 0.78) : height;
    const originY = (availH - totalH) * 0.5 + tileH * 0.58;

    return { tileW, tileH, originX, originY };
  }

  function drawDiamond(ctx, cx, cy, tileW, tileH, fill, stroke, lineWidth) {
    const hw = tileW * 0.5;
    const hh = tileH * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - hh);
    ctx.lineTo(cx + hw, cy);
    ctx.lineTo(cx, cy + hh);
    ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1;
      ctx.stroke();
    }
  }

  function drawIsoBox(ctx, cx, cy, tileW, tileH, heightPx, topColor, leftColor, rightColor, edgeColor) {
    const hw = tileW * 0.5;
    const hh = tileH * 0.5;
    const ty = cy - heightPx;

    // Cara izquierda
    ctx.beginPath();
    ctx.moveTo(cx - hw, ty);
    ctx.lineTo(cx, ty + hh);
    ctx.lineTo(cx, cy + hh);
    ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    ctx.fillStyle = leftColor;
    ctx.fill();

    // Cara derecha
    ctx.beginPath();
    ctx.moveTo(cx + hw, ty);
    ctx.lineTo(cx, ty + hh);
    ctx.lineTo(cx, cy + hh);
    ctx.lineTo(cx + hw, cy);
    ctx.closePath();
    ctx.fillStyle = rightColor;
    ctx.fill();

    // Cara superior
    drawDiamond(ctx, cx, ty, tileW, tileH, topColor, edgeColor, 1.1);
  }

  function drawFloorTile(ctx, cx, cy, tileW, tileH, isAlt) {
    const fill = isAlt ? '#101a2f' : '#0d1527';
    drawDiamond(ctx, cx, cy, tileW, tileH, fill, 'rgba(56, 189, 248, 0.16)', 1);
  }

  function drawMetaPad(ctx, cx, cy, tileW, tileH, time) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.005);
    drawDiamond(ctx, cx, cy, tileW * 0.88, tileH * 0.88, 'rgba(16, 185, 129, 0.18)', '#10b981', 1.6);
    const scale = 0.35 + pulse * 0.25;
    drawDiamond(ctx, cx, cy, tileW * scale, tileH * scale, 'rgba(52, 211, 153, 0.35)', '#34d399', 1.4);
  }

  function drawMark(ctx, cx, cy, tileW, tileH) {
    drawDiamond(ctx, cx, cy, tileW * 0.42, tileH * 0.42, 'rgba(244, 114, 182, 0.25)', '#f472b6', 1.4);
  }

  function drawWall(ctx, cx, cy, tileW, tileH) {
    // Altura compacta para que los muros frontales nunca tapen el centro de las casillas ni los objetos
    const h = tileH * 0.24;
    drawIsoBox(
      ctx,
      cx,
      cy,
      tileW * 0.94,
      tileH * 0.94,
      h,
      '#1e2e4d',
      '#131f38',
      '#0b1325',
      'rgba(94, 234, 212, 0.28)'
    );
  }

  function drawObstacle(ctx, cx, cy, tileW, tileH, time) {
    const h = tileH * 0.34;
    const glow = 0.65 + 0.35 * Math.sin(time * 0.006);
    drawDiamond(ctx, cx, cy, tileW * 0.82, tileH * 0.82, 'rgba(244, 63, 94, 0.14)', `rgba(244, 63, 94, ${0.45 + 0.35 * glow})`, 1.2);
    drawIsoBox(
      ctx,
      cx,
      cy,
      tileW * 0.7,
      tileH * 0.7,
      h,
      '#451a24',
      '#311119',
      '#220a10',
      `rgba(244, 63, 94, ${0.45 + 0.4 * glow})`
    );
    // Cruz de advertencia neón centrada en la cara superior
    const ty = cy - h;
    ctx.save();
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.7 + 0.3 * glow})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - tileW * 0.12, ty - tileH * 0.07);
    ctx.lineTo(cx + tileW * 0.12, ty + tileH * 0.07);
    ctx.moveTo(cx + tileW * 0.12, ty - tileH * 0.07);
    ctx.lineTo(cx - tileW * 0.12, ty + tileH * 0.07);
    ctx.stroke();
    ctx.restore();
  }

  function drawNode(ctx, cx, cy, tileW, tileH, active, time) {
    const h = tileH * 0.18;
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);
    const topCol = active ? '#0d5e63' : '#572a13';
    const leftCol = active ? '#094347' : '#3d1c0c';
    const rightCol = active ? '#052b2e' : '#2a1207';
    const edgeCol = active ? '#00f5d4' : `rgba(251, 146, 60, ${0.6 + 0.4 * pulse})`;

    // Anillo base anclado exactamente dentro del cuadro (cx, cy)
    drawDiamond(
      ctx,
      cx,
      cy,
      tileW * 0.74,
      tileH * 0.74,
      active ? 'rgba(0, 245, 212, 0.14)' : 'rgba(251, 146, 60, 0.14)',
      edgeCol,
      1.3
    );

    drawIsoBox(ctx, cx, cy, tileW * 0.54, tileH * 0.54, h, topCol, leftCol, rightCol, edgeCol);

    // Orbe central apoyado sobre la cara superior del pedestal dentro del mismo cuadro
    const orbY = cy - h - tileH * 0.04;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, orbY, tileW * 0.095, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#2dd4bf' : '#fb923c';
    ctx.shadowColor = active ? '#00f5d4' : '#f97316';
    ctx.shadowBlur = active ? 14 : 10;
    ctx.fill();
    ctx.strokeStyle = active ? '#ccfbf1' : '#ffedd5';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawCrystal(ctx, cx, cy, tileW, tileH, time) {
    const bob = Math.sin(time * 0.005 + cx) * (tileH * 0.055);
    const yCenter = cy - tileH * 0.2 + bob;
    const rW = tileW * 0.13;
    const rH = tileH * 0.34;

    // Base luminosa anclada en el piso para ubicar el cristal dentro de su casilla
    drawDiamond(
      ctx,
      cx,
      cy,
      tileW * 0.56,
      tileH * 0.56,
      'rgba(56, 189, 248, 0.16)',
      'rgba(56, 189, 248, 0.65)',
      1.2
    );

    // Sombra centrada en el cuadro
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + tileH * 0.02, tileW * 0.14, tileH * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cristal facetado centrado directamente sobre (cx, cy)
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(cx, yCenter - rH);
    ctx.lineTo(cx + rW, yCenter);
    ctx.lineTo(cx, yCenter + rH * 0.68);
    ctx.lineTo(cx - rW, yCenter);
    ctx.closePath();
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Brillo interior
    ctx.beginPath();
    ctx.moveTo(cx, yCenter - rH * 0.72);
    ctx.lineTo(cx + rW * 0.45, yCenter);
    ctx.lineTo(cx, yCenter + rH * 0.35);
    ctx.closePath();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.58)';
    ctx.fill();
    ctx.restore();
  }

  function drawRobot(ctx, cx, cy, tileW, tileH, dir, time) {
    const hover = Math.sin(time * 0.007) * 1.8;
    const bodyBaseY = cy - tileH * 0.04 + hover;

    // Sombra de levitación
    ctx.save();
    ctx.fillStyle = 'rgba(0, 245, 212, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + tileH * 0.04, tileW * 0.22, tileH * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cuerpo del robot (caja isométrica elegante)
    const bodyW = tileW * 0.46;
    const bodyH = tileH * 0.46;
    const torsoH = tileH * 0.52;
    drawIsoBox(
      ctx,
      cx,
      bodyBaseY,
      bodyW,
      bodyH,
      torsoH,
      '#cbd5e1',
      '#64748b',
      '#475569',
      '#00f5d4'
    );

    // Cabeza / cúpula
    const headBaseY = bodyBaseY - torsoH - 2;
    const headH = tileH * 0.36;
    drawIsoBox(
      ctx,
      cx,
      headBaseY,
      bodyW * 0.78,
      bodyH * 0.78,
      headH,
      '#f1f5f9',
      '#94a3b8',
      '#64748b',
      '#38bdf8'
    );

    // Vector de dirección en espacio isométrico para el visor y haz de luz
    // dir 0: +x -> (+tileW*0.5, +tileH*0.5)
    // dir 1: +y -> (-tileW*0.5, +tileH*0.5)
    // dir 2: -x -> (-tileW*0.5, -tileH*0.5)
    // dir 3: -y -> (+tileW*0.5, -tileH*0.5)
    const isoDirs = [
      { vx: 0.78, vy: 0.42 },
      { vx: -0.78, vy: 0.42 },
      { vx: -0.78, vy: -0.42 },
      { vx: 0.78, vy: -0.42 }
    ];
    const dVec = isoDirs[((dir % 4) + 4) % 4];
    const visorX = cx + dVec.vx * tileW * 0.14;
    const visorY = headBaseY - headH * 0.52 + dVec.vy * tileH * 0.18;

    // Haz indicador en el suelo para máxima claridad de hacia dónde mira
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + dVec.vx * tileW * 0.1, cy + dVec.vy * tileH * 0.1);
    ctx.lineTo(cx + dVec.vx * tileW * 0.34, cy + dVec.vy * tileH * 0.34);
    ctx.stroke();

    // Visor neón
    ctx.fillStyle = '#00f5d4';
    ctx.shadowColor = '#00f5d4';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(visorX, visorY, Math.max(3, tileW * 0.065), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  CN.Isometric = {
    gridToIso,
    computeMetrics,
    drawFloorTile,
    drawMetaPad,
    drawMark,
    drawWall,
    drawObstacle,
    drawNode,
    drawCrystal,
    drawRobot
  };
})(typeof window !== 'undefined' ? window : globalThis);
