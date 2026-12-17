/* Liquid Glass: low-end tier detection only (real transparency, no fake
   specular/reflection tracking). */
(()=>{try{const low=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=2||!!(navigator.connection&&navigator.connection.saveData);if(low)document.documentElement.dataset.perf="low"}catch(e){}})();
