// 名所 (ノルマンディー・ロワール・ブルターニュ・大西洋・ボルドー): 実物の写真に似せて作る。1 つの名所 = 1 つの関数 (THREE.Object3D を返す)。
// 原点は建物の足もと、+z が道路の方 (正面)。大きさは実物どおり (m)。
import * as THREE from '../../vendor/three.module.min.js';
import { Builder, canvasTex, vTex, gothicTex, latticeTex, drawBrickBay } from '../models.js';

export const LM_WEST = {
};
