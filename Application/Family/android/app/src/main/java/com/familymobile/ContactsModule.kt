package com.familymobile

import android.provider.ContactsContract
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ContactsModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "GiftContactsModule"

  @ReactMethod
  fun getAllContacts(promise: Promise) {
    try {
      val resolver = reactApplicationContext.contentResolver
      val map = LinkedHashMap<String, Triple<String, LinkedHashSet<String>, LinkedHashSet<String>>>()

      resolver.query(
        ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
        arrayOf(
          ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
          ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
          ContactsContract.CommonDataKinds.Phone.NUMBER
        ),
        null,
        null,
        "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} ASC"
      )?.use { cursor ->
        val idIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.CONTACT_ID)
        val nameIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME)
        val numIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER)
        while (cursor.moveToNext()) {
          val id = cursor.getString(idIdx) ?: continue
          val name = cursor.getString(nameIdx)?.trim() ?: continue
          val num = cursor.getString(numIdx)?.trim() ?: ""
          val entry = map.getOrPut(id) { Triple(name, LinkedHashSet(), LinkedHashSet()) }
          if (num.isNotEmpty()) entry.second.add(num)
        }
      }

      resolver.query(
        ContactsContract.CommonDataKinds.Email.CONTENT_URI,
        arrayOf(
          ContactsContract.CommonDataKinds.Email.CONTACT_ID,
          ContactsContract.CommonDataKinds.Email.DISPLAY_NAME,
          ContactsContract.CommonDataKinds.Email.ADDRESS
        ),
        null,
        null,
        null
      )?.use { cursor ->
        val idIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Email.CONTACT_ID)
        val nameIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Email.DISPLAY_NAME)
        val emailIdx = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Email.ADDRESS)
        while (cursor.moveToNext()) {
          val id = cursor.getString(idIdx) ?: continue
          val name = cursor.getString(nameIdx)?.trim() ?: continue
          val email = cursor.getString(emailIdx)?.trim()?.lowercase() ?: ""
          val entry = map.getOrPut(id) { Triple(name, LinkedHashSet(), LinkedHashSet()) }
          if (email.isNotEmpty()) entry.third.add(email)
        }
      }

      val result = Arguments.createArray()
      map.entries
        .sortedBy { it.value.first.lowercase() }
        .forEach { (id, triple) ->
          val item = Arguments.createMap()
          item.putString("id", id)
          item.putString("displayName", triple.first)
          val phonesArr = Arguments.createArray()
          triple.second.forEach { phonesArr.pushString(it) }
          val emailsArr = Arguments.createArray()
          triple.third.forEach { emailsArr.pushString(it) }
          item.putArray("phones", phonesArr)
          item.putArray("emails", emailsArr)
          result.pushMap(item)
        }

      promise.resolve(result)
    } catch (e: Exception) {
      promise.reject("CONTACTS_READ_ERROR", e.message, e)
    }
  }
}
