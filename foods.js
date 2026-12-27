// 100 gram için yaklaşık değerler: ad, kcal, protein, karbonhidrat, yağ, tipik porsiyon (g)
export const FOODS = [
['Ekmek (beyaz)',265,9,49,3,30],['Tam buğday ekmeği',247,13,41,3,30],['Simit',310,10,58,5,110],['Pilav (pişmiş)',150,3,28,3,180],['Bulgur pilavı',120,4,20,3,180],['Makarna (pişmiş)',155,6,30,1,200],
['Mercimek çorbası',60,3,9,1.5,250],['Kuru fasulye yemeği',110,6,14,3,250],['Nohut yemeği',120,6,16,4,250],['Tavuk göğsü (ızgara)',165,31,0,4,150],['Tavuk döner',190,18,5,11,120],['Et döner',240,18,4,17,120],
['Köfte',250,18,6,17,120],['Dana eti (pişmiş)',250,26,0,15,120],['Ton balığı',130,28,0,1,80],['Balık (ızgara)',160,24,0,7,150],['Lahmacun',220,10,28,8,150],['Pide (kıymalı)',260,12,30,10,250],['Menemen',95,5,4,7,200],
['Yumurta (haşlanmış)',155,13,1,11,50],['Beyaz peynir',265,17,2,21,30],['Kaşar peyniri',370,25,2,29,30],['Yoğurt',63,4,5,3.3,200],['Ayran',36,2,3,1.8,250],['Süt',61,3,5,3.3,200],['Zeytin',145,1,4,15,30],['Zeytinyağı',884,0,0,100,10],['Bal',304,0,82,0,20],
['Yulaf ezmesi',380,13,67,7,40],['Muz',89,1,23,0.3,120],['Elma',52,0,14,0.2,180],['Portakal',47,1,12,0.1,180],['Domates',18,1,4,0.2,120],['Salata (yağsız)',20,1,4,0.2,150],['Patates (haşlanmış)',87,2,20,0.1,180],['Patates kızartması',312,3,41,15,120],
['Fındık',628,15,17,61,25],['Ceviz',654,15,14,65,25],['Fıstık ezmesi',588,25,20,50,20],['Bitter çikolata',546,5,61,31,20],['Baklava',430,6,48,24,60],['Pizza',266,11,33,10,150],['Hamburger',255,13,25,12,200],['Kola',42,0,11,0,330]
].map(([name,kcal,p,c,f,g])=>({name,kcal,p,c,f,g}));
