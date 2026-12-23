
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

window.savePdfNative = async function(doc, filename) {
  try {
    const pdfBase64 = doc.output('datauristring').split(',')[1];

    const result = await Filesystem.writeFile({
      path: filename,
      data: pdfBase64,
      directory: Directory.Cache
    });

    await Share.share({
      title: 'IDEA SECTION - Fiche de calcul',
      url: result.uri,
      dialogTitle: 'Enregistrer ou partager le PDF'
    });

  } catch (error) {
    console.error('Erreur export PDF:', error);
    alert('Impossible de créer le PDF : ' + error.message);
  }
};
