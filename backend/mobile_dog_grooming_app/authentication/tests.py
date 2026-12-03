import base64
from profile.models import Customer, Groomer

from rest_framework import status
from rest_framework.test import APITestCase

from .models import ApplicationUser


# Create your tests here.
class CustomerCreateAPIViewTestCase(APITestCase):
    url = '/api/auth/create/customer/'
    
    @classmethod
    def setUpTestData(cls) -> None:        
        customers = Customer.objects.bulk_create([
            Customer(
                firstName= 'Test',
                lastName='Customer',
                street = '123 Main St',
                city = 'Omaha',
                state = 'NE',
                zipCode = '68106',
                email = 'test_customer@gmail.com',
                phoneNumber = '',
            )
        ])
        
        cls.customer_id = customers[0].id
            
    def test_creating_new_customer_userId_should_return_true(self):          
        customer_create_request = {
            'email': 'test_email@gmail.com',
            'password': 'uniquepassword756',
            'customer': self.customer_id
        }
        
        response = self.client.post(self.url, customer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
    def test_createing_customer_userId_with_same_id_as_already_exists_should_return_400(self):
        customer_create_request = {
            'email': 'test_email@gmail.com',
            'password': 'uniquepassword756',
            'customer': self.customer_id
        }
        
        response = self.client.post(self.url, customer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        customer2_create_request = {
            'email': 'email_two@gmail.com',
            'password': 'uniquepassword056',
            'customer': self.customer_id
        }
        
        response = self.client.post(self.url, customer2_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    
    def test_unable_to_delete_customer_using_url(self):
        response = self.client.delete(f"{self.url}", format='json')
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        
        response = self.client.delete(f"{self.url}{self.customer_id}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_creating_new_customer_userId_should_return_400_if_email_not_provided(self):          
        customer_create_request = {
            'password': 'uniquepassword756',
            'customer': self.customer_id
        }
        
        response = self.client.post(self.url, customer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        
    def test_creating_new_customer_userId_should_return_400_if_password_not_provided(self):          
        customer_create_request = {
            'email': 'email_two@gmail.com',
            'customer': self.customer_id
        }
        
        response = self.client.post(self.url, customer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_creating_new_customer_userId_should_return_400_if_customer_not_provided(self):          
        customer_create_request = {
            'email': 'email_two@gmail.com',
            'password': 'uniquepassword756',
        }
        
        response = self.client.post(self.url, customer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        
        
class GroomerCreateAPIViewTestCase(APITestCase):
    url = '/api/auth/create/groomer/'
        
    @classmethod
    def setUpTestData(cls) -> None:
        cls.superuser = ApplicationUser.objects.create_superuser(email='superuser@gmail.com', password='testing123')

        groomer: Groomer = Groomer(
            firstName = 'Test',
            lastName = 'Groomer',
            email = 'test_groomer@example.com',
            phoneNumber = '1231231231',
            availability = "{\"sun\": {\"start\": \"08:00\", \"end\": \"17:00\"}, \"timezone\": \"American/Chicago\"}",
            biography =  'Something here', 
            photo = base64.b64decode('YmFzZTY0ZGF0YQo='), 
            photoData = 'data:image/png;base64'
        )
        
        groomers = Groomer.objects.bulk_create([
            Groomer(
                firstName = 'Test',
                lastName = 'Groomer',
                email = 'test_groomer@example.com',
                phoneNumber = '1231231231',
                availability = "{\"sun\": {\"start\": \"08:00\", \"end\": \"17:00\"}, \"timezone\": \"American/Chicago\"}",
                biography =  'Something here', 
                photo = base64.b64decode('YmFzZTY0ZGF0YQo='), 
                photoData = 'data:image/png;base64'
            ),
            Groomer(
                firstName = 'Test',
                lastName = 'Groomer',
                email = 'test_groomer@example.com',
                phoneNumber = '1231231231',
                availability = "{\"sun\": {\"start\": \"08:00\", \"end\": \"17:00\"}, \"timezone\": \"American/Chicago\"}",
                biography =  'Something here', 
                photo = base64.b64decode('YmFzZTY0ZGF0YQo='), 
                photoData = 'data:image/png;base64'
            )
        ])
        
        cls.groomer_id = groomers[0].id
        cls.existing_groomer = ApplicationUser.objects.create_user(email='test_groomer@gmail.com', password='abcitseasyas123', groomer=groomers[1])
        
    def setUp(self):
        self.client.force_login(self.superuser)
        
    def test_creating_new_groomer_userId_should_return_201(self):        
        groomer_create_request = {
            'email': 'test_email@gmail.com',
            'password': 'uniquepassword756',
            'groomer': self.groomer_id
        }
        
        response = self.client.post(self.url, groomer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
    def test_creating_new_groomer_should_return_403_if_not_superuser(self):
        self.client.force_login(self.existing_groomer)
        groomer_create_request = {
            'email': 'test_email@gmail.com',
            'password': 'uniquepassword756',
            'groomer': self.groomer_id
        }
        
        response = self.client.post(self.url, groomer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
    def test_createing_groomer_userId_with_same_id_as_already_exists_should_return_400(self):
        groomer_create_request = {
            'email': 'test_email@gmail.com',
            'password': 'uniquepassword756',
            'groomer': self.groomer_id
        }
        
        response = self.client.post(self.url, groomer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        groomer2_create_request = {
            'email': 'email_two@gmail.com',
            'password': 'uniquepassword056',
            'groomer': self.groomer_id
        }
        
        response = self.client.post(self.url, groomer2_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    
    def test_unable_to_delete_groomer_using_url(self):
        response = self.client.delete(f"{self.url}", format='json')
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        
        response = self.client.delete(f"{self.url}{self.groomer_id}/", format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_creating_new_groomer_userId_should_return_400_if_email_not_provided(self):          
        groomer_create_request = {
            'password': 'uniquepassword756',
            'groomer': self.groomer_id
        }
        
        response = self.client.post(self.url, groomer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        
    def test_creating_new_groomer_userId_should_return_400_if_password_not_provided(self):          
        groomer_create_request = {
            'email': 'email_two@gmail.com',
            'groomer': self.groomer_id
        }
        
        response = self.client.post(self.url, groomer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_creating_new_groomer_userId_should_return_400_if_groomer_not_provided(self):          
        groomer_create_request = {
            'email': 'email_two@gmail.com',
            'password': 'uniquepassword756',
        }
        
        response = self.client.post(self.url, groomer_create_request, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)