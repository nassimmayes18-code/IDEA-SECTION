
import { registerPlugin } from '@capacitor/core';

const DownloadPdf = registerPlugin('DownloadPdf');

window.savePdfNative = async function(doc, filename) {
  try {
    const pdfBase64 = doc.output('datauristring').split(',')[1];

    const result = await DownloadPdf.save({
      filename: filename,
      data: pdfBase64
    });

    alert('PDF enregistré dans Téléchargements : ' + result.filename);

  } catch (error) {
    console.error('Erreur export PDF:', error);
    alert('Impossible d’enregistrer le PDF : ' + error.message);
  }
};
