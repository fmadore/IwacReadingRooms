// Matières, soleil et développement de l'image.
// La lumière de la fenêtre et ses rebonds sont calculés d'avance (data/lumiere-*.png) ; le soleil, ses ombres
// et les reflets sont dessinés ici. Chaque surface a une couleur, un relief, un brillant et de l'usure sur ses arêtes.

import * as T from '../lib/three-0.187.0.min.js';
import { adresse, recevoir } from './adresses.js';

/** Une texture qui attend son image, déjà retournée. */
export function attendreImage({ couleur = true, repete = true, bandes = true, gris = false } = {}) {
  const t = new T.Texture();
  if (gris) t.format = 1028; // RedFormat : une seule valeur par point, quatre fois moins de mémoire
  t.flipY = false; // déjà retournée au décodage
  t.colorSpace = couleur ? T.SRGBColorSpace : T.NoColorSpace;
  if (repete) t.wrapS = t.wrapT = T.RepeatWrapping;
  if (bandes) t.minFilter = T.LinearMipmapLinearFilter; else { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
  t.anisotropy = 8;
  return t;
}
/** La même, pour un fichier de la salle : `recue` dit quand il est arrivé. Le décodage se fait hors du fil principal. */
export function charger(f, { retourne = true, compter, ...genre } = {}) {
  const t = attendreImage(genre);
  t.userData.recue = recevoir(adresse(`img/${f}`), compter)
    .then((b) => createImageBitmap(b, { imageOrientation: retourne ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
    .then((image) => { t.image = image; t.needsUpdate = true; });
  return t;
}

// ---------------------------------------------------------------- morceaux de calcul communs

const OUTILS = `
  float clarte( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
  // les très hautes lumières sont comprimées avant l'antialias : un bord de fenêtre reste lisse
  vec3 serrer( vec3 c ) { return c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ); }
  vec3 desserrer( vec3 c ) { return c / max( 1.0 - max( c.r, max( c.g, c.b ) ), 1e-3 ); }
  float grain( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
`;

const SOMMET = `
  attribute vec4 teinte;
  #if defined( SONDE )
    uniform sampler2D uSondes; uniform vec3 uSx; uniform vec3 uSz; // première place, écart, nombre
  #elif ! defined( PAN )
    attribute vec4 lum; attribute vec4 dirl; uniform sampler2D uObjets;
  #endif
  uniform vec3 uMiroir;
  varying vec3 vP; varying vec3 vN; centroid varying vec3 vE; centroid varying vec4 vD; centroid varying vec4 vT; varying vec2 vU; varying float vO;
  #ifdef PAPIERS
    attribute float etat;
  #endif

  #ifdef SONDE
  #ifndef MOYENNE
    #define MOYENNE 0.32
  #endif
  uniform vec4 uSy; // les quatre hauteurs des relevés
  vec3 releve( ivec3 i, int d ) { return texelFetch( uSondes, ivec2( i.x * 6 + d, i.y * int( uSz.z ) + i.z ), 0 ).rgb; }
  uniform vec2 uPic; // sous la lampe, un papier recevrait neuf fois ce qu'il reçoit au milieu de la table, et pâlirait : au-delà de tant, on ne lui laisse que telle part. « clarteA », dans salle.js, fait de même
  float serrer( float y ) { return y > uPic.x ? ( uPic.x + ( y - uPic.x ) * uPic.y ) / y : 1.0; }
  /** Lumière reçue en p dans la direction n, d'après les relevés faits au-dessus de la table. */
  void sonder( vec3 p, vec3 n, out vec3 e, out vec4 dir ) {
    float gx = clamp( ( p.x - uSx.x ) / uSx.y, 0.0, uSx.z - 1.001 ), gz = clamp( ( p.z - uSz.x ) / uSz.y, 0.0, uSz.z - 1.001 );
    int iy = p.y < uSy.y ? 0 : p.y < uSy.z ? 1 : 2; float gy = clamp( ( p.y - uSy[ iy ] ) / ( uSy[ iy + 1 ] - uSy[ iy ] ), 0.0, 1.0 );
    ivec3 b = ivec3( int( gx ), iy, int( gz ) ); vec3 f = vec3( fract( gx ), gy, fract( gz ) ); vec3 six[ 6 ];
    for ( int d = 0; d < 6; d++ ) {
      vec3 s = vec3( 0.0 );
      for ( int k = 0; k < 8; k++ ) { ivec3 o = ivec3( k & 1, ( k >> 1 ) & 1, k >> 2 ); vec3 w = mix( 1.0 - f, f, vec3( o ) ); s += releve( b + o, d ) * w.x * w.y * w.z; }
      six[ d ] = s;
    }
    vec3 a = n * n; e = a.x * ( n.x > 0.0 ? six[ 0 ] : six[ 3 ] ) + a.y * ( n.y > 0.0 ? six[ 1 ] : six[ 4 ] ) + a.z * ( n.z > 0.0 ? six[ 2 ] : six[ 5 ] );
    e = mix( e, ( six[ 0 ] + six[ 1 ] + six[ 2 ] + six[ 3 ] + six[ 4 ] + six[ 5 ] ) / 6.0, MOYENNE ); // la table éclairée renvoie de la lumière sur ce qui lui tourne le dos
    vec3 q = vec3( clarte( six[ 0 ] ) - clarte( six[ 3 ] ), clarte( six[ 1 ] ) - clarte( six[ 4 ] ), clarte( six[ 2 ] ) - clarte( six[ 5 ] ) );
    float l = length( q ); dir = vec4( q / max( l, 1e-6 ), clamp( l / max( clarte( e ) * 1.6, 1e-6 ), 0.0, 1.0 ) ); e *= serrer( clarte( e ) );
  }
  #endif
  vec3 deplier( vec2 e ) { e = e * 2.0 - 1.0; vec3 v = vec3( e, 1.0 - abs( e.x ) - abs( e.y ) ); if ( v.z < 0.0 ) v.xy = ( 1.0 - abs( v.yx ) ) * vec2( v.x < 0.0 ? -1.0 : 1.0, v.y < 0.0 ? -1.0 : 1.0 ); return normalize( v ); }
  void main() {
    vec3 p = position; vU = uv; vT = vec4( teinte.rgb * teinte.rgb * 4.2, teinte.a ); vO = 0.0;
    #if defined( PAN )
      vT = vec4( 1.0, 1.0, 1.0, 0.0 ); vE = vec3( 0.0 ); vD = vec4( 0.0 );
    #elif ! defined( SONDE )
      int o = int( dirl.z * 255.0 + 0.5 ) + 256 * int( dirl.w * 255.0 + 0.5 ); vec4 dep = vec4( 0.0, 0.0, 0.0, 1.0 ); // le numéro de l'objet, sur deux octets ; 0 : la salle elle-même
      if ( o > 0 ) { dep = texelFetch( uObjets, ivec2( o & 127, o >> 7 ), 0 ); p += dep.xyz; }
      vO = fract( dep.w );
      if ( dep.w < 0.5 ) { gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); return; }
      vE = exp2( lum.rgb * uBits.y + uBits.x ) - exp2( uBits.x ); vD = vec4( deplier( dirl.xy ), lum.a );
    #endif
    #ifdef PAPIERS
      vO = etat;
    #endif
    mat4 m = modelMatrix;
    vec4 w = m * vec4( p, 1.0 );
    mat3 q = mat3( m ); // divisé par le carré de l'échelle : un papier que l'on aplatit s'éclaire comme un papier plat
    vP = w.xyz * uMiroir; vN = normalize( q * ( normal / vec3( dot( q[0], q[0] ), dot( q[1], q[1] ), dot( q[2], q[2] ) ) ) ) * uMiroir;
    #ifdef SONDE
      sonder( vP, vN, vE, vD );
    #endif
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const LUMIERE = `
  uniform vec3 uOeil; uniform vec3 uSoleil; uniform vec3 uVers; uniform sampler2D uOmbre; uniform mat4 uOmbreM; uniform vec4 uPorte; uniform float uGraine; uniform float uOmbreK;
  uniform samplerCube uCube; uniform float uCubeN; uniform float uEnv; uniform vec3 uAmb; uniform vec3 uEnvLieu; uniform vec3 uPieceA; uniform vec3 uPieceB; uniform float uBrut;

  /** Part du soleil qui atteint p : il n'entre que par la fenêtre de droite, et ses ombres s'adoucissent avec la distance. */
  float ensoleille( vec3 p, vec3 n ) {
    float t = ( uPieceB.x - p.x ) / uVers.x; vec2 q = vec2( p.y + uVers.y * t, p.z + uVers.z * t );
    float f = 0.4 + t * 0.0052; vec2 a = smoothstep( uPorte.xz - f, uPorte.xz + f, q ) * ( 1.0 - smoothstep( uPorte.yw - f, uPorte.yw + f, q ) );
    float passe = a.x * a.y; if ( passe < 0.002 || t < -1.0 ) return 0.0;
    vec3 s = ( uOmbreM * vec4( p + n * 0.35, 1.0 ) ).xyz; float px = 1.0 / float( textureSize( uOmbre, 0 ).x );
    float tour = 6.2831853 * fract( grain( gl_FragCoord.xy ) + uGraine * 0.618034 ), bas = 0.0, nb = 0.0;
    for ( int i = 0; i < 6; i++ ) { float r = sqrt( ( float( i ) + 0.5 ) / 6.0 ) * 0.014, w = tour + float( i ) * 2.399963; float z = textureLod( uOmbre, s.xy + r * vec2( cos( w ), sin( w ) ), 0.0 ).r; if ( z > s.z + 0.5 ) { bas += z - s.z; nb += 1.0; } }
    if ( nb < 0.5 ) return passe;
    float rayon = clamp( bas / nb * uOmbreK * 0.0050, 0.9 * px, 0.022 ), o = 0.0;
    for ( int i = 0; i < 12; i++ ) { float r = sqrt( ( float( i ) + 0.5 ) / 12.0 ) * rayon, w = tour + float( i ) * 2.399963; o += step( textureLod( uOmbre, s.xy + r * vec2( cos( w ), sin( w ) ), 0.0 ).r, s.z + 0.5 ); }
    return passe * o / 12.0;
  }
  float ggx( float nh, float a ) { float d = nh * nh * ( a * a - 1.0 ) + 1.0; return a * a / ( 3.14159265 * d * d ); }
  float visible( float nl, float nv, float a ) { float k = a * 0.5; return 0.25 / ( ( nl * ( 1.0 - k ) + k ) * ( nv * ( 1.0 - k ) + k ) ); }
  vec3 eclat( vec3 n, vec3 v, vec3 l, float r, vec3 f0 ) {
    vec3 h = normalize( v + l ); float nl = max( dot( n, l ), 0.0 ), nv = max( dot( n, v ), 0.06 ), a = r * r, f = pow( 1.0 - max( dot( v, h ), 0.0 ), 5.0 );
    return ( f0 + ( 1.0 - f0 ) * f ) * ggx( max( dot( n, h ), 0.0 ), a ) * visible( nl, nv, a ) * nl;
  }
  /** Ce que la salle renvoie vers la surface, corrigé de la place où le reflet a été pris. */
  vec3 reflet( vec3 p, vec3 r, float rug ) {
    vec3 a = ( uPieceB - p ) / r, b = ( uPieceA - p ) / r, m = max( a, b ); vec3 d = p + r * min( m.x, min( m.y, m.z ) ) - uEnvLieu;
    return textureLod( uCube, normalize( d ), uCubeN * rug * ( 2.0 - rug ) ).rgb * uEnv;
  }
  vec2 dfg( float r, float nv ) { vec4 k = r * vec4( -1.0, -0.0275, -0.572, 0.022 ) + vec4( 1.0, 0.0425, 1.04, -0.04 ); float q = min( k.x * k.x, exp2( -9.28 * nv ) ) * k.x + k.y; return vec2( -1.04, 1.04 ) * q + k.zw; }
`;

const FRAGMENT = `
  varying vec3 vP; varying vec3 vN; centroid varying vec3 vE; centroid varying vec4 vD; centroid varying vec4 vT; varying vec2 vU; varying float vO;
  uniform vec3 uCouleur; uniform vec3 uUse; uniform vec4 uTaille; // 1/largeur, 1/hauteur, relief, rugosité de l'usure
  uniform float uRug; uniform float uAlpha; uniform float uEmet; uniform float uPoussiere; uniform sampler2D uCarte; uniform sampler2D uSurf; uniform sampler2D uGrain;
  uniform vec4 uJeu; // réglages communs : force du relief, usure, reflets, saleté
  #ifdef TEXTES
    uniform sampler2D uCases;
    #ifdef GLACES
      uniform float uGlaces[ GLACES ];
    #endif
  #endif
  #ifdef FEUILLE
    uniform vec2 uPapier; // taille de la feuille, comptée en carreaux de la texture du papier
  #endif
  #if defined( SOL ) || defined( MUR )
    uniform sampler2D uLum; uniform vec4 uPiece; // x0, largeur, z0, profondeur
    uniform vec4 uFen; // ce que les fenêtres prennent des murs : x du fond, z de droite
  #endif
  #ifdef MUR
    uniform sampler2D uSale; // salissures.webp : film sale, puis peinture partie (voir l'atelier, murs.py)
    uniform sampler2D uFente; // fissures.webp : à quelle distance passe la fissure, de 3 cm (noir) à 0 (blanc)
    #ifdef BAIES
      uniform vec2 uBaies[ BAIES ]; // plusieurs fenêtres au mur de droite : ce que chacune en prend
    #endif
    #ifdef TEINTES
      uniform vec3 uTeintes[ 5 ]; // une peinture par pan : gauche, droite, fond, entrée, plafond
    #endif
    /** Place d'un point sur le plan des murs : gauche, droite, fond et entrée, plafond (nombresDesMurs, dans plan.js). m : marge, pour ne pas lire le panneau voisin. */
    vec2 plan( vec3 p, vec3 n, float m ) {
      float l = clamp( ( p.z - uPiece.z ) / uPiece.w, m * PLAN_MP, 1.0 - m * PLAN_MP ), h = clamp( p.y / PLAN_HAUT, m * PLAN_MH, 1.0 - m * PLAN_MH ), w = clamp( ( p.x - uPiece.x ) / uPiece.y, m * PLAN_ML, 1.0 - m * PLAN_ML );
      if ( n.y < -0.5 ) return vec2( l * PLAN_P, ( PLAN_H3 + w * PLAN_W ) / PLAN_H );
      if ( n.x > 0.5 ) return vec2( l * PLAN_P, h * PLAN_H1 / PLAN_H );
      if ( n.x < -0.5 ) return vec2( l * PLAN_P, ( PLAN_H1 + h * PLAN_H1 ) / PLAN_H );
      return vec2( w * PLAN_L + ( n.z < 0.0 ? PLAN_D : 0.0 ), ( PLAN_H2 + h * PLAN_H1 ) / PLAN_H );
    }
    float sale( vec2 q, float k ) { return texture( uSale, vec2( ( q.x + k ) * 0.5, q.y ) ).r; }
    vec3 relever( vec3 n, float h ) { vec3 a = dFdx( vP ), b = dFdy( vP ), p = cross( b, n ), q = cross( n, a ); float d = dot( a, p ); return normalize( abs( d ) * n - sign( d ) * ( dFdx( h ) * p + dFdy( h ) * q ) ); }
  #endif
  #ifdef SOL
    uniform sampler2D uReflet; uniform vec2 uEcran;
    #ifdef CHEMIN
      uniform sampler2D uChemin; // chemin.webp : où l'on a marché, de 0 (jamais) à 1 (tous les jours)
    #endif
  #endif

  vec3 desLog( vec3 c ) { return exp2( c * uBits.y + uBits.x ) - exp2( uBits.x ); }
  vec3 bosseler( vec3 n, vec2 uv, vec2 pente ) {
    vec3 a = dFdx( vP ), b = dFdy( vP ); vec2 c = dFdx( uv ), d = dFdy( uv ); vec3 p = cross( b, n ), q = cross( n, a );
    vec3 t = p * c.x + q * d.x, s = p * c.y + q * d.y; float k = inversesqrt( max( max( dot( t, t ), dot( s, s ) ), 1e-20 ) );
    return normalize( n - ( t * pente.x + s * pente.y ) * k );
  }
  void main() {
    vec3 geo = normalize( vN ) * ( gl_FrontFacing ? 1.0 : -1.0 ), v = normalize( uOeil - vP ), n = geo, E = vE, D = vD.xyz; float conc = vD.w;
    #if defined( SOL )
      vec2 uv = vP.xz * uTaille.xy;
    #elif defined( MUR )
      vec2 uv = ( abs( vN.x ) > 0.5 ? vP.zy : abs( vN.y ) > 0.5 ? vP.xz : vP.xy ) * uTaille.xy;
    #else
      vec2 uv = vU * uTaille.xy;
    #endif
    vec3 c = uCouleur * vT.rgb; float rug = uRug, creux = 1.0;
    #ifdef TEXTES
      vec4 k = texelFetch( uCases, ivec2( int( vU.x ), 0 ), 0 ); vec2 f = vec2( fract( vU.x ), vU.y ), w = mix( k.xy, k.zw, f );
      vec3 lu = textureGrad( uCarte, w, dFdx( vU ) * ( k.zw - k.xy ), dFdy( vU ) * ( k.zw - k.xy ) ).rgb;
      #ifndef CRAIE
        c *= lu;
      #endif
      #ifdef GLACES
        if ( uGlaces[ int( vU.x ) ] > 0.5 ) rug = 0.28; // le papier glacé d'un magazine, parmi le papier de presse
      #elif defined( COUVERTURE )
        if ( vU.x >= float( COUVERTURE ) ) rug = 0.28; // le papier glacé d'un magazine, après le papier de presse
      #endif
    #elif defined( IMAGE )
      vec3 im = texture( uCarte, uv ).rgb; c *= im;
      #ifdef VARIE
        c *= 0.86 + 0.28 * texture( uGrain, vU * 0.0091 + vP.yx * 0.0017 + 0.13 ).r; // la même image ne se répète jamais tout à fait
      #endif
      #ifdef FIL
        // le fil du bois, vu de près : des fibres et des pores plus fins que l'image
        float f1 = texture( uGrain, vU * vec2( 0.115, 0.0062 ) ).r, f2 = texture( uGrain, vU * vec2( 0.31, 0.017 ) + 0.37 ).r, pore = smoothstep( 0.66, 0.80, f2 ) * smoothstep( 0.35, 0.65, f1 );
        c *= ( 0.80 + 0.24 * f1 + 0.16 * f2 ) * ( 1.0 - 0.30 * pore );
      #endif
      #ifdef SOL
        c *= 0.82 + 0.36 * texture( uGrain, vP.xz * 0.0011 ).r;
      #endif
    #endif
    #ifdef SURF
      #ifdef FEUILLE
        uv *= uPapier;
      #endif
      vec4 s = texture( uSurf, uv ); rug = s.b * uRug; n = bosseler( geo, uv, ( s.rg - 0.5 ) * 3.0 * uTaille.z * uJeu.x ); creux = s.a;
      n = normalize( mix( n, geo, 0.85 * smoothstep( 0.55, 0.12, abs( dot( geo, v ) ) ) ) ); // vu en biais, un relief fin ne scintille plus
    #endif
    #ifdef FIL
      rug = clamp( rug + 0.10 * ( f1 - 0.5 ) + 0.22 * pore, 0.0, 1.0 );
    #endif
    #ifdef GRENU
      // vinyle : un grain pressé, terni là où l'on s'assied
      float g1 = texture( uGrain, vU * 0.21 ).r, g2 = texture( uGrain, vU * 0.031 + 0.4 ).r; c *= 0.75 + 0.7 * g2; rug = clamp( rug + 0.34 * g2 - 0.08 + 0.16 * ( g1 - 0.5 ), 0.0, 1.0 ); n = bosseler( geo, vU, ( vec2( texture( uGrain, vU * 0.21 + vec2( 0.004, 0.0 ) ).r, texture( uGrain, vU * 0.21 + vec2( 0.0, 0.004 ) ).r ) - g1 ) * 1.1 );
    #endif
    // arêtes frottées : le vernis part, le carton blanchit, par endroits seulement
    #ifndef SANSUSURE
      float g = texture( uGrain, vU * 0.021 + vP.yx * 0.004 ).r * 0.62 + texture( uGrain, vU * 0.11 ).r * 0.38;
      float us = smoothstep( 0.66, 1.02, vT.a * uJeu.y * 0.56 + g * 0.72 ) * min( vT.a * 3.0, 1.0 );
      c = mix( c, uUse * ( 0.75 + 0.5 * g ), us * 0.85 ); rug = mix( rug, uTaille.w, us );
    #endif
    // poussière sur ce qui est à plat, salissures au bas des murs et des meubles
    float gros = texture( uGrain, vP.xz * 0.006 + vP.y * 0.0031 ).r;
    float pous = uPoussiere * smoothstep( 0.55, 0.95, geo.y ) * ( 0.35 + 0.65 * gros );
    #ifdef SOL
      #ifdef CHEMIN
        float passe = smoothstep( 0.04, 0.86, texture( uChemin, vec2( ( vP.x - uPiece.x ) / uPiece.y, ( vP.z - uPiece.z ) / uPiece.w ) ).r + ( texture( uGrain, vP.xz * 0.0037 ).r - 0.5 ) * 0.3 );
      #else
        float axe = 12.0 + 56.0 * smoothstep( 90.0, 290.0, vP.z ), t0 = texture( uGrain, vP.xz * 0.0037 ).r, passe = smoothstep( 74.0, 14.0, abs( vP.x - axe ) + ( t0 - 0.5 ) * 46.0 ) * smoothstep( -470.0, -400.0, vP.z );
      #endif
      c = mix( c, vec3( clarte( c ) ) * vec3( 1.16, 1.02, 0.92 ) * 1.18, passe * 0.42 ); rug = clamp( rug + 0.20 - 0.24 * passe, 0.0, 1.0 ); pous = ( 1.0 - passe ) * ( 0.10 + 0.26 * gros );
    #endif
    c = mix( c, vec3( 0.36, 0.32, 0.27 ), pous ); rug = mix( rug, 0.95, pous );
    #ifndef SOL
      float bas = exp( -max( vP.y, 0.0 ) * 0.085 ) * uJeu.w; c *= 1.0 - bas * ( 0.35 + 0.65 * gros ) * 0.75;
    #endif
    #ifdef MUR
      #ifdef TEINTES
        c *= vN.y < -0.5 ? uTeintes[ 4 ] : vN.x > 0.5 ? uTeintes[ 0 ] : vN.x < -0.5 ? uTeintes[ 1 ] : vN.z > 0.5 ? uTeintes[ 2 ] : uTeintes[ 3 ];
      #endif
      if ( abs( vN.y ) < 0.5 ) {
        float s = abs( vN.x ) > 0.5 ? vP.z : vP.x, raies = texture( uGrain, vec2( s * 0.0021, vP.y * 0.031 ) ).r, fin = texture( uGrain, vec2( s * 0.012, vP.y * 0.11 ) ).r;
        float frotte = smoothstep( 78.0, 18.0, vP.y ) * smoothstep( 0.42, 0.78, raies * 0.65 + fin * 0.35 ); c *= 1.0 - frotte * vec3( 0.20, 0.23, 0.27 );
        vec2 f = vN.z > 0.5 ? uFen.xy : vN.x < -0.5 ? uFen.zw : vec2( 1e4 ); float sous = smoothstep( f.x - 3.0, f.x + 4.0, s ) * ( 1.0 - smoothstep( f.y - 4.0, f.y + 3.0, s ) );
        #ifdef BAIES
          if ( vN.x < -0.5 ) { sous = 0.0; for ( int i = 0; i < BAIES; i++ ) { vec2 b = uBaies[ i ]; sous = max( sous, smoothstep( b.x - 3.0, b.x + 4.0, s ) * ( 1.0 - smoothstep( b.y - 4.0, b.y + 3.0, s ) ) ); } }
        #endif
        float coule = 0.7 * sous * smoothstep( 0.50, 0.80, texture( uGrain, vec2( s * 0.043, vP.y * 0.0016 + 0.3 ) ).r ) * smoothstep( COULE_A, COULE_B, vP.y ) * ( 1.0 - smoothstep( COULE_C, COULE_D, vP.y ) ); c *= 1.0 - coule * vec3( 0.26, 0.29, 0.33 );
      }
      // ce que l'eau, les mains et l'adhésif ont laissé : la peinture se lève, puis part ; dessous, l'enduit
      vec2 lieu = plan( vP, vN, 0.0006 ), cm = lieu * vec2( PLAN_CM ); float fin2 = texture( uGrain, cm * 0.0131 ).r, tres = texture( uGrain, cm * 0.047 ).r, jeu = ( fin2 - 0.5 ) * 0.16 + ( tres - 0.5 ) * 0.09;
      float film = sale( lieu, 0.0 ), part = sale( lieu, 1.0 ) + jeu, nu = smoothstep( 0.485, 0.515, part ), leve = smoothstep( 0.40, 0.48, part ) * ( 1.0 - nu ), gros2 = texture( uGrain, cm * 0.0037 + 0.21 ).r, pres = texture( uFente, lieu ).r + jeu * 0.10, bord = mix( 0.990, 0.925, smoothstep( 0.28, 0.72, gros2 * 0.6 + fin2 * 0.4 ) ), fente = smoothstep( bord, bord + 0.035, pres ), levre = smoothstep( bord - 0.13, bord - 0.03, pres ) * ( 1.0 - fente ); // la fissure s'ouvre, se referme, disparaît par endroits
      c *= 1.0 - film * ( 0.62 + 0.7 * fin2 ) * vec3( 0.44, 0.50, 0.59 ); c = mix( c, c * vec3( 0.76, 0.70, 0.59 ) * ( 0.78 + 0.44 * tres ), nu ); c *= ( 1.0 + 0.07 * leve + 0.05 * levre ) * mix( vec3( 1.0 ), vec3( 0.60, 0.565, 0.52 ), fente );
      rug = mix( rug, 1.0, max( nu, film ) ); n = relever( n, ( 1.0 - nu ) * 0.10 + leve * 0.05 + levre * 0.025 - fente * 0.05 );
    #endif
    #if defined( SOL )
      vec2 q = vec2( ( vP.x - uPiece.x ) / uPiece.y, ( vP.z - uPiece.z ) / uPiece.w ); E = desLog( texture( uLum, q ).rgb ); D = vec3( 0.0, 1.0, 0.0 ); conc = 0.35;
    #elif defined( MUR )
      E = desLog( texture( uLum, plan( vP, vN, 0.003 ) ).rgb ); D = normalize( vec3( -0.2, 0.25, 0.6 ) + geo ); conc = 0.5;
    #endif
    E *= uAmb; rug = clamp( rug, 0.09, 1.0 );
    float nv = max( dot( n, v ), 0.03 ), force = clamp( clarte( E ) * 7.0, 0.0, 1.0 );
    // la lumière d'avant : la direction d'où elle vient surtout fait lire le relief
    float gd = max( dot( geo, D ), 0.12 ), k2 = mix( 1.0, clamp( dot( n, D ) / gd, 0.0, 2.2 ), conc * 0.85 );
    vec3 L = c * E * k2 * mix( 1.0, 0.55 + 0.6 * creux, 0.6 );
    vec3 f0 = vec3( 0.04 );
    L += E * conc * 2.6 * eclat( n, v, D, max( rug, 0.3 ), f0 );
    #ifndef SANSSOLEIL
      float nl = dot( n, uVers );
      if ( uSoleil.r > 0.0 && dot( geo, uVers ) > 0.0 && nl > 0.0 ) { float o = ensoleille( vP, geo ); L += uSoleil * o * ( c * nl + 3.14159265 * eclat( n, v, uVers, max( rug, 0.16 ), f0 ) ); }
    #endif
    vec2 ab = dfg( rug, nv ); vec3 r = reflect( -v, n );
    #ifdef SOL
      vec2 e = gl_FragCoord.xy / uEcran; float loin = length( uOeil - vP );
      vec3 mi = vec3( 0.0 ); float ray = rug * rug * 0.10, a = 6.2831853 * fract( grain( gl_FragCoord.xy ) + uGraine * 0.618034 );
      for ( int i = 0; i < 6; i++ ) { float t = sqrt( ( float( i ) + 0.5 ) / 6.0 ), w = a + float( i ) * 2.399963; mi += desserrer( textureLod( uReflet, e + ( n.xz - geo.xz ) * vec2( 0.12, 0.2 ) + ray * t * vec2( cos( w ) * 0.55, sin( w ) * 1.5 ), rug * 4.5 ).rgb ); }
      L += mi / 6.0 * ( f0 * ab.x + ab.y ) * uJeu.z * mix( 1.0, 0.45, smoothstep( 0.45, 0.8, rug ) );
    #else
      L += reflet( vP, r, rug ) * ( f0 * ab.x + ab.y ) * force * uJeu.z * mix( 0.7, 1.0, creux );
    #endif
    L += c * uEmet;
    #ifdef PRISE
      L = mix( L, L * 1.5 + c * 0.02, vO );
    #endif
    float alpha = uAlpha;
    #ifdef CRAIE
      vec2 bord = min( f, 1.0 - f ) / max( fwidth( vU ), vec2( 1e-6 ) ); // de loin, les étiquettes voisines de la planche déteignent sur le bord
      alpha = clarte( lu ) * smoothstep( 0.5, 2.5, min( bord.x, bord.y ) );
    #endif
    #ifdef VERRE
      alpha = clamp( uAlpha + pow( 1.0 - nv, 4.0 ) * 0.7, 0.0, 1.0 );
    #endif
    gl_FragColor = vec4( uBrut > 0.5 ? min( L, vec3( 40.0 ) ) : serrer( max( L, 0.0 ) ), alpha );
  }
`;

/** Une matière de la salle. `commun` porte ce que toutes partagent : lumière, soleil, reflets, réglages. */
export function matiere(commun, regle, { nom = '', image = null, surface = null, sonde = false, defs = {}, plus = {}, ...reste } = {}) {
  const [l, h] = regle.taille, m = new T.ShaderMaterial({
    defines: { ...(image ? { IMAGE: '' } : {}), ...(surface ? { SURF: '' } : {}), ...(sonde ? { SONDE: '' } : {}), ...defs },
    uniforms: {
      ...commun, uCouleur: { value: new T.Vector3(...regle.couleur) }, uUse: { value: new T.Vector3(...regle.use) }, uTaille: { value: new T.Vector4(1 / l, 1 / h, regle.pente || 1, regle.userug) },
      uRug: { value: regle.rug }, uAlpha: { value: regle.alpha ?? 1 }, uEmet: { value: 0 }, uPoussiere: { value: regle.poussiere || 0 }, uCarte: { value: image }, uSurf: { value: surface }, ...plus,
    },
    vertexShader: `uniform vec2 uBits;\n${OUTILS}\n${SOMMET}`,
    fragmentShader: `uniform vec2 uBits;\n${OUTILS}\n${LUMIERE}\n${FRAGMENT}`,
    ...reste,
  });
  m.name = nom;
  return m;
}

/** Pour l'ombre du soleil : seule compte la distance à la fenêtre. */
export function matiereOmbre(commun) {
  return new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { uObjets: commun.uObjets, uOmbreM: commun.uOmbreM },
    vertexShader: `
      attribute vec4 dirl; uniform sampler2D uObjets; uniform mat4 uOmbreM; varying float vZ;
      void main() {
        vec3 p = position; int o = int( dirl.z * 255.0 + 0.5 ) + 256 * int( dirl.w * 255.0 + 0.5 ); vec4 d = vec4( 0.0, 0.0, 0.0, 1.0 ); if ( o > 0 ) d = texelFetch( uObjets, ivec2( o & 127, o >> 7 ), 0 );
        vec4 q = uOmbreM * vec4( p + d.xyz, 1.0 ); vZ = q.z; gl_Position = d.w < 0.5 ? vec4( 0.0, 0.0, 2.0, 1.0 ) : vec4( q.xy * 2.0 - 1.0, 0.5 - q.z / 2400.0, 1.0 );
      }`,
    fragmentShader: 'varying float vZ; void main() { gl_FragColor = vec4( vZ, 0.0, 0.0, 1.0 ); }',
  });
}

// ---------------------------------------------------------------- du calcul à l'image

const PLEIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

/** Image à grande dynamique, moyenne de plusieurs prises quand rien ne bouge, halo très discret, puis développement. */
export class Tirage {
  constructor(moteur) {
    this.moteur = moteur;
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene = new T.Scene().add(this.quad);
    this.cam = new T.PerspectiveCamera();
    this.niveaux = [];
    const passe = (frag, uniforms, plus = {}) => new T.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: `varying vec2 vUv;\n${OUTILS}\n${frag}`, uniforms, depthTest: false, depthWrite: false, ...plus });
    // du relief en gris à une pente, avec la rugosité et la hauteur à côté
    this.pente = passe(`
      uniform sampler2D t; uniform vec2 k;
      float lire( ivec2 p, int x ) { ivec2 s = textureSize( t, 0 ); int c = s.x / 2; p = ivec2( ( p.x + c ) % c, ( p.y + s.y ) % s.y ); return texelFetch( t, ivec2( p.x + x * c, p.y ), 0 ).r; }
      void main() {
        ivec2 s = textureSize( t, 0 ), p = ivec2( vUv * vec2( s.x / 2, s.y ) );
        vec2 d = vec2( lire( p + ivec2( 1, 0 ), 0 ) - lire( p - ivec2( 1, 0 ), 0 ), lire( p + ivec2( 0, 1 ), 0 ) - lire( p - ivec2( 0, 1 ), 0 ) ) * k;
        gl_FragColor = vec4( clamp( d / 3.0 + 0.5, 0.0, 1.0 ), lire( p, 1 ), lire( p, 0 ) );
      }`, { t: { value: null }, k: { value: new T.Vector2() } });
    this.ajoute = passe('uniform sampler2D t; uniform float part; void main() { gl_FragColor = vec4( texture( t, vUv ).rgb, part ); }', { t: { value: null }, part: { value: 1 } },
      { transparent: true, blending: T.CustomBlending, blendSrc: 204, blendDst: 205, blendSrcAlpha: 201, blendDstAlpha: 200 });
    this.descend = passe(`
      uniform sampler2D t; uniform vec2 pas; uniform float seuil;
      vec3 lire( vec2 d ) { vec3 c = texture( t, vUv + d * pas ).rgb; if ( seuil < 0.0 ) return c; c = min( desserrer( c ), vec3( 24.0 ) ); float l = max( c.r, max( c.g, c.b ) ); return c * max( 0.0, l - seuil ) / max( l, 1e-4 ); }
      void main() {
        vec3 c = lire( vec2( 0.0 ) ) * 4.0 + lire( vec2( -1.0 ) ) + lire( vec2( 1.0 ) ) + lire( vec2( 1.0, -1.0 ) ) + lire( vec2( -1.0, 1.0 ) );
        gl_FragColor = vec4( c / 8.0, 1.0 );
      }`, { t: { value: null }, pas: { value: new T.Vector2() }, seuil: { value: 0 } });
    this.monte = passe(`
      uniform sampler2D t; uniform vec2 pas; uniform float force;
      void main() {
        vec3 c = texture( t, vUv ).rgb * 4.0;
        for ( int i = -1; i <= 1; i += 2 ) for ( int j = -1; j <= 1; j += 2 ) c += texture( t, vUv + vec2( i, j ) * pas ).rgb;
        for ( int i = -1; i <= 1; i += 2 ) c += 2.0 * ( texture( t, vUv + vec2( i, 0 ) * pas ).rgb + texture( t, vUv + vec2( 0, i ) * pas ).rgb );
        gl_FragColor = vec4( c / 16.0 * force, 1.0 );
      }`, { t: { value: null }, pas: { value: new T.Vector2() }, force: { value: 1 } }, { blending: T.CustomBlending, blendSrc: 201, blendDst: 201, transparent: true });
    this.fin = passe(`
      uniform sampler2D t; uniform sampler2D halo; uniform vec2 pas; uniform float expo; uniform float forceHalo; uniform float voile; uniform vec3 blanc; uniform vec4 courbe; // contraste, saturation, netteté, choix
      // AgX : les couleurs franches le restent, les hautes lumières pâlissent sans virer
      vec3 agx( vec3 c ) {
        c = mat3( 0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104 ) * c;
        c = clamp( ( log2( max( c, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 ); vec3 a = c * c, b = a * a;
        c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
        float l = clarte( c ); c = pow( max( c, 0.0 ), vec3( courbe.x ) ); c = clarte( c ) + courbe.y * ( c - clarte( c ) );
        c = mat3( 1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116 ) * c;
        return clamp( c, 0.0, 1.0 );
      }
      vec3 aces( vec3 c ) {
        c = mat3( 0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777 ) * c; vec3 a = c * ( c + 0.0245786 ) - 0.000090537, b = c * ( 0.983729 * c + 0.4329510 ) + 0.238081;
        c = mat3( 1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602 ) * ( a / b ); c = max( c, 0.0 ); c = clarte( c ) + courbe.y * ( c - clarte( c ) ); return pow( clamp( c, 0.0, 1.0 ), vec3( courbe.x / 2.2 ) );
      }
      vec3 voir( vec2 p ) { return texture( t, p ).rgb; }
      void main() {
        vec3 c = voir( vUv ), v = ( voir( vUv + vec2( pas.x, 0.0 ) ) + voir( vUv - vec2( pas.x, 0.0 ) ) + voir( vUv + vec2( 0.0, pas.y ) ) + voir( vUv - vec2( 0.0, pas.y ) ) ) * 0.25;
        c = clamp( c + clamp( c - v, -0.06, 0.06 ) * courbe.z, 0.0, 0.998 ); c = desserrer( c ) + texture( halo, vUv ).rgb * forceHalo;
        vec2 q = vUv - 0.5; c *= 1.0 - voile * dot( q, q ); c *= expo * blanc;
        c = courbe.w > 0.5 ? aces( c ) : agx( c );
        gl_FragColor = vec4( c + ( grain( gl_FragCoord.xy ) - 0.5 ) / 255.0, 1.0 );
      }`, { t: { value: null }, halo: { value: null }, pas: { value: new T.Vector2() }, expo: { value: 1 }, forceHalo: { value: 0.05 }, voile: { value: 0.3 }, blanc: { value: new T.Vector3(1, 1, 1) }, courbe: { value: new T.Vector4(1.25, 1.2, 0.35, 0) } });
  }
  /** Prépare la surface d'une matière : la pente se calcule une fois, puis se lit d'un coup avec la rugosité. */
  surface(grise, [l, h], relief) {
    const c = grise.image.width / 2, r = grise.image.height, cible = new T.WebGLRenderTarget(c, r, { type: T.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8 });
    this.pente.uniforms.t.value = grise; this.pente.uniforms.k.value.set((relief * c) / (2 * l), (relief * r) / (2 * h));
    this.passer(this.pente, cible);
    return cible.texture;
  }
  taille(l, h) {
    this.liberer();
    const type = T.HalfFloatType, plein = { type, generateMipmaps: false, minFilter: T.LinearFilter };
    this.image = new T.WebGLRenderTarget(l, h, { ...plein, samples: 4 });
    this.somme = new T.WebGLRenderTarget(l, h, { ...plein, depthBuffer: false });
    this.fin.uniforms.pas.value.set(1 / l, 1 / h);
    let a = l, b = h;
    for (let i = 0; i < 6 && Math.min(a, b) > 12; i++) {
      a = Math.max(2, Math.round(a / 2)); b = Math.max(2, Math.round(b / 2));
      this.niveaux.push(new T.WebGLRenderTarget(a, b, { ...plein, depthBuffer: false }));
    }
  }
  passer(matiere, vers) {
    this.quad.material = matiere;
    this.moteur.setRenderTarget(vers);
    this.moteur.render(this.scene, this.cam);
  }
  /** vues : qui regarde quelle part de l'image, [{ cam, part, avant, developper }]. part : [x, y, largeur, hauteur] en pixels, depuis le bas à gauche ; rien, pour toute l'image. avant et developper : ce qu'il faut régler avant de la dessiner, puis de la développer.
   *  prise : 0 pour une image neuve ; ensuite, chaque prise s'ajoute à la moyenne. */
  rendre(scene, vues, prise = 0) {
    const g = this.moteur, n = this.niveaux, auto = g.autoClear, { image } = this;
    for (const { cam, part, avant } of vues) {
      avant();
      image.scissorTest = !!part; if (part) image.scissor.set(...part);
      g.setRenderTarget(image); g.clear(); g.render(scene, cam);
    }
    image.scissorTest = false;
    g.autoClear = false;
    this.ajoute.uniforms.t.value = this.image.texture; this.ajoute.uniforms.part.value = 1 / (prise + 1); this.passer(this.ajoute, this.somme);
    g.autoClear = auto;
    let source = this.somme;
    const u = this.descend.uniforms;
    n.forEach((c, i) => { u.t.value = source.texture; u.pas.value.set(0.5 / c.width, 0.5 / c.height); u.seuil.value = i ? -1 : this.seuil ?? 1; this.passer(this.descend, c); source = c; });
    g.autoClear = false;
    const m = this.monte.uniforms;
    for (let i = n.length - 1; i > 0; i--) { m.t.value = n[i].texture; m.pas.value.set(1 / n[i].width, 1 / n[i].height); m.force.value = 0.9; this.passer(this.monte, n[i - 1]); }
    g.autoClear = auto;
    this.fin.uniforms.t.value = this.somme.texture; this.fin.uniforms.halo.value = n[0].texture;
    for (const { part, developper } of vues) {
      developper();
      g.setScissorTest(!!part); if (part) g.setScissor(...part);
      this.passer(this.fin, null);
    }
    g.setScissorTest(false);
  }
  liberer() { this.image?.dispose(); this.somme?.dispose(); for (const n of this.niveaux) n.dispose(); this.niveaux = []; }
}
